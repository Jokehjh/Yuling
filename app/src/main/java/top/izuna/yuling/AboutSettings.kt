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
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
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
            AboutAction("检查更新",
                when {
                    busy -> status.ifBlank { "正在检查…" }
                    status.isNotBlank() -> status
                    else -> "点击联网检查，发现新版本会自动下载并调起安装"
                },
                ink, accent, enabled = interactive && !busy,
            ) {
                if (YulingUpdater.SOURCE.isBlank()) {
                    status = "未配置更新源：构建时用 YULING_UPDATE_SOURCE 指定清单地址"
                } else {
                busy = true
                status = "正在检查…"
                scope.launch {
                    val info = withContext(Dispatchers.IO) { YulingUpdater.checkSelected(context) }
                    if (info == null) {
                        status = "检查失败：更新源不可达"; busy = false
                    } else if (!YulingUpdater.isNewer(info.version, version)) {
                        status = "已是最新版本 $version"; busy = false
                    } else if (info.version == YulingUpdater.skipped(context)) {
                        status = "已跳过 ${info.version}，可在下方「跳过此版本」恢复"; busy = false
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
            var skipped by remember { mutableStateOf(YulingUpdater.skipped(context)) }
            AboutAction("跳过此版本",
                if (skipped.isBlank()) "标记后检查更新会略过该版本，不提醒也不下载"
                else "已跳过 $skipped · 点按恢复提醒",
                ink, accent, enabled = interactive && !busy,
            ) {
                if (skipped.isBlank()) {
                    val info = YulingUpdater.checkSelected(context)
                    if (info == null) status = "检查失败：更新源不可达"
                    else if (!YulingUpdater.isNewer(info.version, version)) status = "已是最新版本 $version，无需跳过"
                    else {
                        YulingUpdater.skip(context, info.version)
                        skipped = info.version
                        status = "已跳过 ${info.version}"
                    }
                } else {
                    YulingUpdater.unskip(context)
                    skipped = ""
                    status = "已恢复更新提醒"
                }
            }
            val channel = remember { mutableStateOf(YulingUpdater.channel(context)) }
            AboutAction("更新通道",
                if (channel.value == YulingUpdater.CHANNEL_GITHUB) "GitHub Releases · 点按切回官网清单"
                else "官网清单 · 点按切到 GitHub Releases",
                ink, accent, enabled = interactive && !busy,
            ) {
                val next = if (channel.value == YulingUpdater.CHANNEL_GITHUB) YulingUpdater.CHANNEL_OFFICIAL else YulingUpdater.CHANNEL_GITHUB
                YulingUpdater.setChannel(context, next)
                channel.value = next
                status = ""
            }
            AboutInfo("更新源", when (channel.value) {
                YulingUpdater.CHANNEL_GITHUB -> "github.com/Jokehjh/Yuling/releases"
                else -> YulingUpdater.SOURCE.ifBlank { "未配置（构建时用 YULING_UPDATE_SOURCE 指定）" }
            }, ink)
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
        WindowGroup("听歌统计", dark) {
            var stats by remember { mutableStateOf(PlayStats.summary(context)) }
            AboutInfo("今日听歌", PlayStats.duration(stats.todaySeconds), ink)
            AboutInfo("累计听歌", PlayStats.duration(stats.totalSeconds), ink)
            AboutInfo("播放次数", "${stats.listens} 次", ink)
            AboutInfo("最常听", if (stats.topArtist.isBlank()) "还没有记录" else "${stats.topArtist}（${stats.topArtistListens} 次）", ink)
            AboutAction("清空统计", "只清空本地计数，不影响播放历史", ink, accent, enabled = interactive) {
                PlayStats.clear(context)
                stats = PlayStats.summary(context)
            }
        }
        WindowGroup("关于", dark) {
            AboutInfo("屿灵", "版本 $version", ink)
            AboutInfo("本项目基于 Folia-rust 二次开发", null, ink)
            AboutInfo("包名", "top.izuna.Yuling", ink)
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
private fun AboutInfo(title: String, detail: String?, ink: Color) {
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).padding(vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp)) {
        WindowText(title, ink, 15, FontWeight.Medium, lineHeight = 22)
        if (detail != null) WindowText(detail, ink.copy(alpha = .55f), 12, lineHeight = 18)
    }
}
