// 发现新版本时盖在整屏上的更新页：图标、名字、这次更新了什么，两个按钮。
package top.izuna.yuling

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import top.izuna.yuling.spatial.sceneInk

@Composable
internal fun UpdatePromptHost(dark: Boolean) {
    val info = UpdateCenter.pending ?: return
    val context = LocalContext.current
    val app = FoliaApp.from(context)
    val ink = if (dark) Color(0xFFF2F0EC) else sceneInk(false)
    val accent = MaterialTheme.colorScheme.primary
    val card = if (dark) Color(0xFF141416) else Color(0xFFFDFCFA)
    // 应用图标是自适应图标（XML），painterResource 只认矢量图和位图，直接读会抛
    // IllegalArgumentException。这里用 PackageManager 取 Drawable，自己画进位图。
    val appIcon = remember(context) {
        runCatching {
            val drawable = context.packageManager.getApplicationIcon(context.packageName)
            val side = 168
            val bitmap = android.graphics.Bitmap.createBitmap(side, side, android.graphics.Bitmap.Config.ARGB_8888)
            drawable.setBounds(0, 0, side, side)
            drawable.draw(android.graphics.Canvas(bitmap))
            bitmap.asImageBitmap()
        }.getOrNull()
    }
    var busy by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()

    val dismiss = {
        if (!busy) {
            UpdateCenter.dismiss()
        }
    }

    Dialog(
        onDismissRequest = dismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false, dismissOnClickOutside = !busy),
    ) {
        Column(
            Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.52f))
                .padding(horizontal = 26.dp),
            verticalArrangement = Arrangement.Center,
        ) {
            Column(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(card)
                    .border(1.dp, ink.copy(alpha = 0.08f), RoundedCornerShape(24.dp))
                    .padding(horizontal = 20.dp, vertical = 20.dp),
            ) {
                // 图标 + 名字 + 新版本号
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        Modifier
                            .size(52.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(ink.copy(alpha = 0.06f)),
                        contentAlignment = Alignment.Center,
                    ) {
                        if (appIcon != null) {
                            androidx.compose.foundation.Image(
                                bitmap = appIcon,
                                contentDescription = null,
                                modifier = Modifier.size(52.dp).clip(RoundedCornerShape(14.dp)),
                            )
                        } else {
                            BasicText(
                                "屿",
                                style = TextStyle(color = ink.copy(alpha = 0.7f), fontSize = 22.sp, fontWeight = FontWeight.SemiBold),
                            )
                        }
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        BasicText(
                            "屿灵",
                            style = TextStyle(color = ink, fontSize = 18.sp, lineHeight = 24.sp, fontWeight = FontWeight.SemiBold),
                        )
                        BasicText(
                            "新版本 v${info.version}",
                            style = TextStyle(color = ink.copy(alpha = 0.55f), fontSize = 12.sp, lineHeight = 17.sp),
                        )
                    }
                    Box(
                        Modifier
                            .clip(CircleShape)
                            .background(accent.copy(alpha = 0.12f))
                            .padding(horizontal = 9.dp, vertical = 4.dp),
                    ) {
                        BasicText(
                            "可更新",
                            style = TextStyle(color = accent, fontSize = 11.sp, lineHeight = 15.sp, fontWeight = FontWeight.Medium),
                        )
                    }
                }

                Spacer(Modifier.height(16.dp))
                BasicText(
                    "本次更新",
                    style = TextStyle(color = ink, fontSize = 14.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold),
                )
                Spacer(Modifier.height(8.dp))
                Column(
                    Modifier
                        .fillMaxWidth()
                        .heightIn(max = 260.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(ink.copy(alpha = 0.045f))
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 13.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    val rows = info.notes.split('\n', '；', ';')
                        .map { it.trim().trimStart('·', '•', '-', '*', ' ') }
                        .filter { it.isNotEmpty() }
                    if (rows.isEmpty()) {
                        NoteLine("修复已知问题，优化播放与歌词体验", ink)
                    } else {
                        rows.forEach { line ->
                            val heading = listOf("新增", "修复", "优化", "调整", "其他").any { line.startsWith(it) }
                            if (heading) {
                                BasicText(
                                    line,
                                    style = TextStyle(color = ink, fontSize = 13.sp, lineHeight = 19.sp, fontWeight = FontWeight.SemiBold),
                                )
                            } else {
                                NoteLine(line, ink)
                            }
                        }
                    }
                }

                if (status.isNotBlank()) {
                    Spacer(Modifier.height(10.dp))
                    BasicText(
                        status,
                        style = TextStyle(color = ink.copy(alpha = 0.6f), fontSize = 12.sp, lineHeight = 17.sp),
                    )
                }

                Spacer(Modifier.height(18.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Box(
                        Modifier
                            .weight(1f)
                            .heightIn(min = 46.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(ink.copy(alpha = 0.06f))
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                enabled = !busy,
                            ) { dismiss() },
                        contentAlignment = Alignment.Center,
                    ) {
                        BasicText(
                            if (busy) "下载中" else "暂不更新",
                            style = TextStyle(color = ink.copy(alpha = if (busy) 0.35f else 0.75f), fontSize = 14.sp, fontWeight = FontWeight.Medium),
                        )
                    }
                    Box(
                        Modifier
                            .weight(1.3f)
                            .heightIn(min = 46.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(accent)
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                enabled = !busy,
                            ) {
                                if (busy) return@clickable
                                busy = true
                                status = "正在下载…"
                                scope.launch {
                                    val progress: (Int) -> Unit = { percent ->
                                        status = if (percent >= 0) "正在下载 $percent%" else "正在下载…"
                                    }
                                    val file = withContext(Dispatchers.IO) {
                                        YulingUpdater.download(context, info.url, info.version, progress)
                                            ?: run {
                                                kotlinx.coroutines.delay(2_000)
                                                YulingUpdater.download(context, info.url, info.version, progress)
                                            }
                                    }
                                    busy = false
                                    status = when {
                                        file == null -> "下载失败：网络中断或安装包校验未通过"
                                        !YulingUpdater.install(context, file) -> "请先允许 屿灵 安装未知来源应用，再点一次"
                                        else -> "下载完成，正在调起安装器"
                                    }
                                    if (file != null) UpdateCenter.pending = null
                                }
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        if (busy) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                CircularProgressIndicator(
                                    modifier = Modifier.size(16.dp),
                                    strokeWidth = 2.dp,
                                    color = Color.White,
                                )
                                BasicText("下载中", style = TextStyle(color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Medium))
                            }
                        } else {
                            BasicText("立即更新", style = TextStyle(color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Medium))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun NoteLine(text: String, ink: Color) {
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        BasicText(
            "·",
            style = TextStyle(color = ink.copy(alpha = 0.45f), fontSize = 12.sp, lineHeight = 19.sp),
        )
        BasicText(
            text,
            style = TextStyle(color = ink.copy(alpha = 0.78f), fontSize = 12.sp, lineHeight = 19.sp, fontFamily = FontFamily.Default),
        )
    }
}
