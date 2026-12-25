// Settings -> About: version card, manual update check, update source and project credits.
package top.izuna.yuling

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import top.izuna.yuling.spatial.sceneInk
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
internal fun AboutSettingsSection(dark: Boolean, interactive: Boolean) {
    val context = LocalContext.current
    val ink = sceneInk(dark)
    val accent = MaterialTheme.colorScheme.primary
    val version = BuildConfig.VERSION_NAME
    val updateSource = remember(context) { YulingUpdater.source(context) }
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var licenseDoc by remember { mutableStateOf<LicenseDoc?>(null) }
    val scope = rememberCoroutineScope()

    licenseDoc?.let { doc -> LicenseDocumentView(doc, dark) { licenseDoc = null } }
    if (licenseDoc == null) Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        WindowGroup(null, dark) {
            Column(Modifier.fillMaxWidth().padding(top = 4.dp, bottom = 8.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                BasicText("屿灵 v$version", style = TextStyle(
                    color = ink, fontFamily = FontFamily.Default, fontSize = 24.sp,
                    lineHeight = 30.sp, fontWeight = FontWeight.SemiBold))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("android-arm64", if (version.contains("beta")) "内测版" else "正式版").forEach { chip ->
                        Box(Modifier.background(accent.copy(alpha = .10f), RoundedCornerShape(20.dp))
                            .padding(horizontal = 10.dp, vertical = 4.dp)) {
                            WindowText(chip, accent, 11, lineHeight = 16)
                        }
                    }
                }
            }
        }
        WindowGroup("更新", dark) {
            val app = FoliaApp.from(context)
            AboutSwitch(
                title = "自动检查更新",
                detail = if (app.updateSettings.autoCheck) "已开启：前台自动检查，发现新版本弹出更新页" else "打开后自动检查，有新版就弹更新页",
                checked = app.updateSettings.autoCheck,
                dark = dark,
                enabled = interactive,
            ) { app.updateSettings.applyAutoCheck(it) }
            AboutSwitch(
                title = "每两小时检测一次",
                detail = if (app.updateSettings.intervalCheck) "已开启：每 2 小时查一次最新安装包" else "打开后每 2 小时查一次最新安装包",
                checked = app.updateSettings.intervalCheck,
                dark = dark,
                enabled = interactive,
            ) { app.updateSettings.applyIntervalCheck(it) }
            AboutAction("检查更新",
                when {
                    busy -> status.ifBlank { "正在检查…" }
                    status.isNotBlank() -> status
                    else -> "点击联网检查，发现新版本会自动下载并调起安装"
                },
                ink, accent, enabled = interactive && !busy,
            ) {
                if (updateSource.isBlank()) {
                    status = "未配置更新源：构建时用 YULING_UPDATE_SOURCE 指定清单地址"
                } else {
                busy = true
                status = "正在检查…"
                scope.launch {
                    val info = withContext(Dispatchers.IO) { YulingUpdater.check(context) }
                    if (info == null) {
                        status = "检查失败：更新源不可达"; busy = false
                    } else if (!YulingUpdater.isNewer(info.version, version)) {
                        status = "已是最新版本 $version"; busy = false
                    } else {
                        status = "发现新版本 ${info.version}，开始下载"
                        val progress: (Int) -> Unit = { percent ->
                            status = if (percent >= 0) "正在下载 $percent%" else "正在下载…"
                        }
                        val file = withContext(Dispatchers.IO) {
                            YulingUpdater.download(context, info.url, info.version, progress)
                                ?: run { kotlinx.coroutines.delay(2_000); YulingUpdater.download(context, info.url, info.version, progress) }
                        }
                        busy = false
                        status = if (file == null) "下载失败：网络中断或安装包校验未通过，请稍后重试"
                        else if (!YulingUpdater.install(context, file)) "请先允许 屿灵 安装未知来源应用，再点一次检查更新"
                        else "下载完成，正在调起安装器"
                    }
                }
                }
            }
            AboutInfo("更新源", updateSource.ifBlank { "未配置（构建时用 YULING_UPDATE_SOURCE 指定）" }, ink)
        }
        WindowGroup("诊断", dark) {
            var perfRunning by remember { mutableStateOf(PerfLog.isRunning()) }
            var perfLive by remember { mutableStateOf(PerfLog.live()) }
            LaunchedEffect(perfRunning) {
                while (perfRunning) {
                    perfLive = PerfLog.live()
                    delay(900)
                }
            }
            var compat by remember { mutableStateOf(RenderCompat.enabled) }
            AboutAction("兼容渲染",
                if (compat) "已开启：顶栏与卡片不再做实时模糊，低配机更稳" else "低配机卡顿或掉帧时可开启，牺牲毛玻璃换流畅",
                ink, accent, enabled = interactive,
            ) {
                compat = RenderCompat.toggle(context)
            }
            AboutAction("性能日志",
                when {
                    !perfRunning -> "开启后逐秒采样帧率、掉帧率与最长单帧，仅用于排查卡顿"
                    perfLive.isNotBlank() -> perfLive
                    else -> "正在采样…"
                },
                ink, accent, enabled = interactive,
            ) {
                perfRunning = PerfLog.toggle(context)
                perfLive = PerfLog.live()
            }
            if (perfRunning || PerfLog.isRunning()) {
                AboutAction("分享日志", "把机型、刷新率与帧率统计发出来，便于定位问题", ink, accent,
                    enabled = interactive,
                ) { PerfLog.share(context) }
            }
        }
        WindowGroup("关于", dark) {
            AboutInfo("屿灵", "版本 $version", ink)
            AboutInfo("本项目基于 Folia-rust 二次开发", null, ink)
            AboutInfo("包名", "top.izuna.Yuling", ink)
            AboutInfo("许可", "GNU Affero General Public License v3.0", ink)
            var copiedGroup by remember { mutableStateOf(false) }
            var copiedChannel by remember { mutableStateOf(false) }
            LaunchedEffect(copiedGroup) { if (copiedGroup) { delay(1600); copiedGroup = false } }
            LaunchedEffect(copiedChannel) { if (copiedChannel) { delay(1600); copiedChannel = false } }
            AboutAction(
                "用户交流群",
                if (copiedGroup) "群号 1130479879 · 已复制" else "群号 1130479879 · 点按复制",
                ink, accent, enabled = interactive,
            ) {
                val clipboard = context.getSystemService(android.content.ClipboardManager::class.java)
                clipboard?.setPrimaryClip(android.content.ClipData.newPlainText("屿灵用户交流群", "1130479879"))
                copiedGroup = true
            }
            AboutAction(
                "QQ 屿灵官方频道",
                if (copiedChannel) "频道号 pd35160550 · 已复制" else "频道号 pd35160550 · 点按复制",
                ink, accent, enabled = interactive,
            ) {
                val clipboard = context.getSystemService(android.content.ClipboardManager::class.java)
                clipboard?.setPrimaryClip(android.content.ClipData.newPlainText("屿灵 QQ 官方频道", "pd35160550"))
                copiedChannel = true
            }
        }
        WindowGroup("开源许可", dark) {
            LicenseDoc.entries.forEach { doc ->
                AboutAction(
                    doc.title,
                    when (doc) {
                        LicenseDoc.Notice -> "修改日期与逐条改动，AGPL-3.0 第 5(a) 条要求的显著通知"
                        LicenseDoc.License -> "GNU Affero General Public License v3.0 全文"
                        LicenseDoc.ThirdParty -> "上游项目、内置源码、Rust 与 Android 依赖、预编译库、素材"
                    },
                    ink, accent, enabled = interactive,
                ) { licenseDoc = doc }
            }
            AboutAction(
                "源代码",
                "github.com/Jokehjh/Yuling · 与安装包版本对应，AGPL-3.0 要求一并提供",
                ink, accent, enabled = interactive,
            ) {
                runCatching {
                    context.startActivity(android.content.Intent(
                        android.content.Intent.ACTION_VIEW,
                        android.net.Uri.parse("https://github.com/Jokehjh/Yuling"),
                    ))
                }
            }
        }
    }
}

@Composable
private fun AboutAction(title: String, detail: String, ink: Color, accent: Color,
                        enabled: Boolean, onClick: () -> Unit) {
    val source = remember { MutableInteractionSource() }
    Column(Modifier.fillMaxWidth()
        .springPress().clickable(interactionSource = source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
        .semantics { contentDescription = "$title：$detail" }
        .padding(vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            WindowText(title, if (enabled) ink else ink.copy(alpha = .4f), 15,
                FontWeight.Medium, lineHeight = 22, modifier = Modifier.weight(1f))
            WindowText("›", if (enabled) ink.copy(alpha = .45f) else ink.copy(alpha = .2f), 16, lineHeight = 22)
        }
        WindowText(detail, if (enabled) ink.copy(alpha = .55f) else ink.copy(alpha = .3f), 12, lineHeight = 18)
    }
}

@Composable
private fun AboutSwitch(
    title: String,
    detail: String,
    checked: Boolean,
    dark: Boolean,
    enabled: Boolean,
    onChange: (Boolean) -> Unit,
) {
    val ink = sceneInk(dark)
    Row(
        Modifier.fillMaxWidth().heightIn(min = 56.dp).padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            WindowText(title, if (enabled) ink else ink.copy(alpha = .4f), 15, FontWeight.Medium, lineHeight = 22)
            WindowText(detail, ink.copy(alpha = .55f), 12, lineHeight = 18)
        }
        androidx.compose.material3.Switch(checked = checked, onCheckedChange = if (enabled) onChange else null)
    }
}

@Composable
private fun AboutInfo(title: String, detail: String?, ink: Color) {
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).padding(vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp)) {
        WindowText(title, ink, 15, FontWeight.Medium, lineHeight = 22)
        if (detail != null) WindowText(detail, ink.copy(alpha = .55f), 12, lineHeight = 18)
    }
}
