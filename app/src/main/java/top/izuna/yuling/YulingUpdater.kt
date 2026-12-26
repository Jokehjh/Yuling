// In-app update channel: reads a manifest page, downloads the APK and hands it to the installer.
package top.izuna.yuling

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import org.json.JSONObject
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileOutputStream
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

    data class Info(val version: String, val url: String, val notes: String)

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
        return Info(version, url, json.optString("notes"))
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

    private const val PART_NAME = "Yuling-update.apk.part"

    /** 下载到一半的字节数，界面上显示「已暂停 · 42%」时用得上。 */
    fun downloadedBytes(context: Context): Long =
        File(File(context.cacheDir, "updates"), PART_NAME).let { if (it.exists()) it.length() else 0L }

    /**
     * 可暂停的下载：字节先落在 .part 里，取消（暂停）时不删，下次带 Range 续传；
     * 只有校验通过的完整包才改名成正式文件，所以「暂停」在任何一个字节位置都安全。
     */
    suspend fun download(
        context: Context,
        url: String,
        expectedVersion: String? = null,
        onProgress: (Int) -> Unit = {},
    ): File? = try {
        lastError = null
        perform(context, url, expectedVersion, onProgress)
    } catch (cancel: CancellationException) {
        throw cancel
    } catch (error: Throwable) {
        android.util.Log.w("YulingUpdater", "download failed for $url", error)
        lastError = error.message ?: error.javaClass.simpleName
        null
    }

    /** 上一次下载失败的真正原因，设置页与弹窗都直接显示它，不再糊成一句「网络中断」。 */
    @Volatile
    var lastError: String? = null

    private suspend fun perform(
        context: Context,
        url: String,
        expectedVersion: String?,
        onProgress: (Int) -> Unit,
        retried: Boolean = false,
    ): File = withContext(Dispatchers.IO) {
        val dir = File(context.cacheDir, "updates").apply { mkdirs() }
        val target = File(dir, "Yuling-update.apk")
        val part = File(dir, PART_NAME)
        // 同一个包上次已经下完了（比如安装权限被拦），别再拉 40 MB。
        if (target.length() > 1_000_000L) {
            val existing = context.packageManager.getPackageArchiveInfo(target.absolutePath, 0)
            if (existing?.packageName == context.packageName &&
                (expectedVersion == null || existing.versionName == expectedVersion)
            ) return@withContext target
        }
        target.delete()
        var offset = if (part.exists()) part.length() else 0L
        if (offset < 256 * 1024L) { part.delete(); offset = 0L }
        // Range 必须在 open() 建连之前设好：读过 responseCode 再 setRequestProperty 会抛
        // IllegalStateException: Already connected，下载会当场失败。
        val connection = open(url, offset, resume = offset > 0L)
        try {
            val code = connection.responseCode
            if (code == 416 && offset > 0L && !retried) {
                // 本地残包比服务器上的包还长（上一个版本留下的），丢掉从 0 重来。
                connection.disconnect()
                part.delete()
                return@withContext perform(context, url, expectedVersion, onProgress, true)
            }
            val resumed = code == 206
            if (!resumed && code !in 200..299) throw IllegalStateException("HTTP $code from ${connection.url}")
            if (!resumed) { part.delete(); offset = 0L }
            val length = connection.contentLengthLong
            val total = if (resumed && length > 0) offset + length else length
            if (resumed && total > 0) onProgress(((offset * 100) / total).toInt().coerceIn(0, 100))
            connection.inputStream.use { input ->
                FileOutputStream(part, resumed).use { fileOut ->
                    val output = BufferedOutputStream(fileOut, 64 * 1024)
                    val buffer = ByteArray(64 * 1024)
                    var copied = offset
                    var lastPercent = -1
                    while (true) {
                        // 暂停就是在这里抛出去：文件已经落了盘，续传接着写。
                        currentCoroutineContext().ensureActive()
                        val read = input.read(buffer)
                        if (read < 0) break
                        output.write(buffer, 0, read)
                        copied += read
                        if (total > 0) {
                            val percent = (copied * 100 / total).toInt().coerceIn(0, 100)
                            if (percent != lastPercent) { lastPercent = percent; onProgress(percent) }
                        } else if (copied / (4 * 1024 * 1024) != (copied - read) / (4 * 1024 * 1024)) {
                            onProgress(-1)
                        }
                    }
                    output.flush()
                }
            }
        } finally {
            connection.disconnect()
        }
        if (part.length() <= 1_000_000L) throw IllegalStateException("downloaded ${part.length()} bytes")
        val archive = context.packageManager.getPackageArchiveInfo(part.absolutePath, 0)
            ?: throw IllegalStateException("not an apk")
        if (archive.packageName != context.packageName) throw IllegalStateException("package mismatch: ${archive.packageName}")
        if (target.exists()) target.delete()
        if (!part.renameTo(target)) {
            part.copyTo(target, overwrite = true)
            part.delete()
        }
        target
    }

    /** One manual hop loop: HttpURLConnection skips some cross-host redirects on older devices. */
    private fun open(address: String, offset: Long = 0L, resume: Boolean = false): HttpURLConnection {
        var current = address
        repeat(6) {
            val connection = (URL(current).openConnection() as HttpURLConnection).apply {
                connectTimeout = 30_000
                readTimeout = 60_000
                instanceFollowRedirects = false
                setRequestProperty("User-Agent", "Yuling-Updater")
                setRequestProperty("Accept", "*/*")
                // 续传要求从 offset 开始；跳转后的新连接也要带，所以放在这里统一设。
                if (resume && offset > 0L) setRequestProperty("Range", "bytes=$offset-")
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
