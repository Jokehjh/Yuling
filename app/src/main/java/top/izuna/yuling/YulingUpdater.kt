// In-app update channel: reads a manifest page, downloads the APK and hands it to the installer.
package top.izuna.yuling

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

internal object YulingUpdater {
    /** 兜底通道：资源、BuildConfig 都拿不到时用它，绝不让「未配置」出现在用户眼里。 */
    private const val FALLBACK_SOURCE = "https://4mn06zfjx0bbm.doubao.link/app/app_17k637eefw7"

    /**
     * 更新源要在运行时读，不能直接用 BuildConfig 常量：
     * BuildConfig 的 String 是编译期常量，增量构建里旧的空值会被折进字节码 ——
     * 出现过「包里有地址、界面上写未配置」的情况。资源字符串每次都跟着构建重新合并。
     */
    fun source(context: Context): String {
        val fromResource = runCatching { context.getString(R.string.update_source) }.getOrNull().orEmpty()
        return fromResource.trim()
            .ifBlank { BuildConfig.UPDATE_SOURCE.trim() }
            .ifBlank { FALLBACK_SOURCE }
    }

    data class Info(val version: String, val url: String, val notes: String, val sha256: String = "")

    /**
     * 通道加固（都踩过）：
     * 1) 清单块按大括号配平提取，不再强依赖 @@/MANIFEST@@ 结束标记 —— 曾经因为模板更新时丢了
     *    结束标记，清单内容明明在页面上，App 却一直报「更新源不可达」；
     * 2) 主源失败依次退到内置兜底源、GitHub Pages 上的纯 JSON 备源，每个源重试两次；
     * 3) 请求带 no-cache、显式检查状态码，避免中间层把旧页面缓存住。
     */
    private const val JSON_FALLBACK = "https://jokehjh.github.io/Yuling/update.json"

    /** 官网页面里也嵌了一份同样的清单，清单页被误改/缺标记时靠它兜住。 */
    private const val SITE_SOURCE = "https://4mn06zfjx0bbm.doubao.link/app/app_17m0uetpudx"

    fun check(context: Context, source: String = source(context)): Info? {
        val candidates = listOf(source, FALLBACK_SOURCE, SITE_SOURCE, JSON_FALLBACK)
            .map { it.trim() }.filter { it.isNotEmpty() }.distinct()
        for (address in candidates) {
            repeat(2) {
                val info = runCatching { resolve(address) }
                    .onFailure { android.util.Log.w("YulingUpdater", "check failed for $address", it) }
                    .getOrNull()
                if (info != null) return info
            }
        }
        return null
    }

    private fun resolve(address: String): Info? {
        val text = fetch(address, 12_000)
        val json = JSONObject(manifestJson(text) ?: return null)
        val version = json.optString("version").ifBlank { return null }
        val url = json.optString("url").ifBlank { return null }
        return Info(version, url, json.optString("notes"), json.optString("sha256"))
    }

    /**
     * 安装包签名指纹（证书 DER 的 SHA-256）。
     * 更新链路只比包名是不够的：任何人打一个同名 top.izuna.Yuling 都能被装上。
     * 这里拿「当前已安装包的签名」跟「下载到的包」比，换签名也仍然成立。
     */
    private fun signatureOf(context: Context, path: String?): String? {
        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            PackageManager.GET_SIGNING_CERTIFICATES
        } else {
            @Suppress("DEPRECATION") PackageManager.GET_SIGNATURES
        }
        val archive = runCatching {
            context.packageManager.getPackageArchiveInfo(path ?: context.packageCodePath, flags)
        }.getOrNull() ?: return null
        val certificate = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val signing = archive.signingInfo ?: return null
            if (signing.hasMultipleSigners()) signing.apkContentsSigners.firstOrNull()
            else signing.signingCertificateHistory?.firstOrNull()
        } else {
            @Suppress("DEPRECATION") archive.signatures?.firstOrNull()
        } ?: return null
        return java.security.MessageDigest.getInstance("SHA-256")
            .digest(certificate.toByteArray())
            .joinToString("") { "%02x".format(it.toInt() and 0xff) }
    }

    /** 取出清单 JSON：优先 @@MANIFEST@@ 标记后的第一个完整对象，其次把整段当 JSON 试。 */
    private fun manifestJson(text: String): String? {
        val marker = text.indexOf("@@MANIFEST@@")
        val body = if (marker >= 0) text.substring(marker + "@@MANIFEST@@".length) else text
        val start = body.indexOf('{')
        if (start < 0) return null
        var depth = 0
        var inString = false
        var escaped = false
        for (index in start until body.length) {
            val ch = body[index]
            when {
                escaped -> escaped = false
                ch == '\\' && inString -> escaped = true
                ch == '"' -> inString = !inString
                inString -> Unit
                ch == '{' -> depth++
                ch == '}' -> {
                    depth--
                    if (depth == 0) return body.substring(start, index + 1)
                }
            }
        }
        return null
    }

    fun isNewer(candidate: String, current: String): Boolean {
        fun numbers(value: String) = value.split('-', '+').first()
            .split('.').mapNotNull { it.trim().toIntOrNull() }
        val a = numbers(candidate)
        val b = numbers(current)
        for (index in 0 until maxOf(a.size, b.size)) {
            val left = a.getOrElse(index) { 0 }
            val right = b.getOrElse(index) { 0 }
            if (left != right) return left > right
        }
        return false
    }

    fun download(context: Context, url: String, expectedVersion: String? = null,
                 expectedSha256: String = "", onProgress: (Int) -> Unit = {}): File? = runCatching {
        val dir = File(context.cacheDir, "updates").apply { mkdirs() }
        val target = File(dir, "Yuling-update.apk")
        val installedSignature = signatureOf(context, null)
        fun verified(file: File): Boolean {
            if (file.length() <= 1_000_000L) return false
            val archive = context.packageManager.getPackageArchiveInfo(file.absolutePath, 0) ?: return false
            if (archive.packageName != context.packageName) return false
            if (expectedVersion != null && archive.versionName != expectedVersion) return false
            if (expectedSha256.isNotBlank() && !sha256Of(file).equals(expectedSha256.trim(), ignoreCase = true)) return false
            // 只比包名挡不住同名包：签名必须与当前安装的一致。
            val candidate = signatureOf(context, file.absolutePath)
            return installedSignature != null && candidate != null && candidate.equals(installedSignature, ignoreCase = true)
        }
        // A previous attempt may already have fetched the very same build (for example the
        // install-permission prompt interrupted it); reuse it instead of pulling 40 MB again.
        if (verified(target)) return@runCatching target
        dir.listFiles()?.forEach { it.delete() }
        val connection = open(url)
        try {
            val code = connection.responseCode
            if (code !in 200..299) throw IllegalStateException("HTTP $code from ${connection.url}")
            val total = connection.contentLengthLong
            val length = connection.getHeaderField("Content-Length")?.toLongOrNull() ?: -1L
            val known = if (total > 0) total else length
            connection.inputStream.use { input ->
                target.outputStream().use { output ->
                    val buffer = ByteArray(64 * 1024)
                    var copied = 0L
                    var lastPercent = -1
                    while (true) {
                        val read = input.read(buffer)
                        if (read < 0) break
                        output.write(buffer, 0, read)
                        copied += read
                        if (known > 0) {
                            val percent = (copied * 100 / known).toInt().coerceIn(0, 100)
                            if (percent != lastPercent) { lastPercent = percent; onProgress(percent) }
                        } else if (copied / (4 * 1024 * 1024) != (copied - read) / (4 * 1024 * 1024)) {
                            onProgress(-1)
                        }
                    }
                }
            }
        } finally {
            connection.disconnect()
        }
        if (!verified(target)) {
            // 校验不过就当这次下载作废，别把可疑文件留在缓存里等下一次复用。
            target.delete()
            throw IllegalStateException("downloaded package failed verification")
        }
        target
    }.onFailure { android.util.Log.w("YulingUpdater", "download failed for $url", it) }.getOrNull()

    private fun sha256Of(file: File): String {
        val digest = java.security.MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buffer = ByteArray(256 * 1024)
            while (true) {
                val read = input.read(buffer)
                if (read < 0) break
                digest.update(buffer, 0, read)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    /** One manual hop loop: HttpURLConnection skips some cross-host redirects on older devices. */
    private fun open(address: String): HttpURLConnection {
        var current = address
        repeat(6) {
            val connection = (URL(current).openConnection() as HttpURLConnection).apply {
                connectTimeout = 30_000
                readTimeout = 60_000
                instanceFollowRedirects = false
                setRequestProperty("User-Agent", "Yuling-Updater")
                setRequestProperty("Accept", "*/*")
            }
            if (connection.responseCode in 300..399) {
                val location = connection.getHeaderField("Location") ?: return connection
                connection.disconnect()
                current = URL(URL(current), location).toString()
                return@repeat
            }
            return connection
        }
        throw IllegalStateException("too many redirects")
    }

    fun install(context: Context, apk: File): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !context.packageManager.canRequestPackageInstalls()
        ) {
            runCatching {
                context.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
            return false
        }
        val uri = runCatching {
            FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", apk)
        }.getOrNull() ?: return false
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            clipData = android.content.ClipData.newRawUri("apk", uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        if (runCatching { context.startActivity(intent) }.isSuccess) return true
        val installer = Intent(Intent.ACTION_INSTALL_PACKAGE).apply {
            data = uri
            putExtra(Intent.EXTRA_RETURN_RESULT, true)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        return runCatching { context.startActivity(installer) }.isSuccess
    }

    private fun fetch(address: String, timeout: Int): String {
        val connection = (URL(address).openConnection() as HttpURLConnection).apply {
            connectTimeout = timeout
            readTimeout = timeout
            instanceFollowRedirects = true
            useCaches = false
            setRequestProperty("User-Agent", "Yuling-Updater")
            setRequestProperty("Accept", "*/*")
            setRequestProperty("Cache-Control", "no-cache")
            setRequestProperty("Pragma", "no-cache")
        }
        try {
            val code = connection.responseCode
            if (code !in 200..299) throw IllegalStateException("HTTP $code from $address")
            return connection.inputStream.bufferedReader().use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }
}
