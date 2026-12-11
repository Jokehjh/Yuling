// Settings -> 统计: a listening dashboard, kept above 关于 in the rail.
package top.izuna.yuling

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import top.izuna.yuling.spatial.sceneInk
import java.util.Calendar

@Composable
internal fun StatsSettingsSection(dark: Boolean, interactive: Boolean) {
    val context = LocalContext.current
    val ink = sceneInk(dark)
    val accent = MaterialTheme.colorScheme.primary
    var stats by remember { mutableStateOf(PlayStats.summary(context)) }
    LaunchedEffect(Unit) { stats = PlayStats.summary(context) }

    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        // Hero: the one number that matters, on a soft gradient card.
        Column(
            Modifier.fillMaxWidth()
                .clip(RoundedCornerShape(24.dp))
                .background(
                    Brush.linearGradient(
                        listOf(accent.copy(alpha = .20f), accent.copy(alpha = .05f)),
                    ),
                )
                .padding(horizontal = 20.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            WindowText("累计听歌", accent.copy(alpha = .9f), 11, FontWeight.SemiBold, lineHeight = 15)
            val (big, unit, rest) = PlayStats.hero(stats.totalSeconds)
            Row(verticalAlignment = Alignment.Bottom) {
                WindowText(big, ink, 40, FontWeight.SemiBold, lineHeight = 44)
                WindowText(unit, ink.copy(alpha = .55f), 14, FontWeight.Medium, lineHeight = 18,
                    modifier = Modifier.padding(start = 5.dp, bottom = 6.dp))
                if (rest != null) {
                    WindowText(rest, ink.copy(alpha = .55f), 14, FontWeight.Medium, lineHeight = 18,
                        modifier = Modifier.padding(start = 8.dp, bottom = 6.dp))
                }
            }
            WindowText(
                "今天 ${PlayStats.duration(stats.todaySeconds)}　·　最近 7 天 ${PlayStats.duration(stats.weekSeconds)}",
                ink.copy(alpha = .5f), 12, lineHeight = 17,
            )
        }

        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatTile("播放次数", "${stats.listens}", "次", ink, accent, Modifier.weight(1f))
            StatTile("今日", todayHeadline(stats.todaySeconds).first, todayHeadline(stats.todaySeconds).second, ink, accent, Modifier.weight(1f))
            StatTile("本周", weekHeadline(stats.weekSeconds).first, weekHeadline(stats.weekSeconds).second, ink, accent, Modifier.weight(1f))
        }

        WindowGroup("最近 7 天", dark) {
            val peak = stats.days.maxOrNull()?.coerceAtLeast(1L) ?: 1L
            Row(
                Modifier.fillMaxWidth().padding(top = 10.dp, bottom = 2.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                stats.days.forEachIndexed { index, seconds ->
                    val ratio = (seconds.toFloat() / peak.toFloat()).coerceIn(0f, 1f)
                    val today = index == stats.days.lastIndex
                    Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(Modifier.height(64.dp), contentAlignment = Alignment.BottomCenter) {
                            Box(
                                Modifier.width(14.dp)
                                    .height((5f + 59f * ratio).dp)
                                    .clip(RoundedCornerShape(topStart = 7.dp, topEnd = 7.dp, bottomStart = 3.dp, bottomEnd = 3.dp))
                                    .background(
                                        if (today) accent.copy(alpha = .85f)
                                        else accent.copy(alpha = .18f + .22f * ratio)
                                    ),
                            )
                        }
                        WindowText(
                            dayLabel(index, stats.days.lastIndex),
                            if (today) accent else ink.copy(alpha = .45f),
                            10, if (today) FontWeight.SemiBold else FontWeight.Normal, lineHeight = 14,
                            maxLines = 1, softWrap = false,
                        )
                    }
                }
            }
        }

        WindowGroup("最常听", dark) {
            Row(
                Modifier.fillMaxWidth().padding(vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    Modifier.size(38.dp).clip(CircleShape).background(accent.copy(alpha = .14f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Box(Modifier.size(10.dp).clip(CircleShape).background(accent.copy(alpha = .75f)))
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    WindowText(
                        if (stats.topArtist.isBlank()) "还没有记录" else stats.topArtist,
                        if (stats.topArtist.isBlank()) ink.copy(alpha = .5f) else ink,
                        16, FontWeight.SemiBold, lineHeight = 22, maxLines = 1,
                    )
                    WindowText(
                        if (stats.topArtist.isBlank()) "听一会儿，这里会出现你最常循环的人"
                        else "循环 ${stats.topArtistListens} 次",
                        ink.copy(alpha = .5f), 12, lineHeight = 17,
                    )
                }
            }
        }

        ClearRow(ink, accent, interactive) {
            PlayStats.clear(context)
            stats = PlayStats.summary(context)
        }
    }
}

private fun splitDuration(seconds: Long): Pair<String, String> {
    val hours = seconds / 3600
    val minutes = (seconds % 3600) / 60
    return when {
        hours > 0 -> "$hours" to "小时"
        minutes > 0 -> "$minutes" to "分"
        else -> "$seconds" to "秒"
    }
}

private fun todayHeadline(seconds: Long) = splitDuration(seconds)
private fun weekHeadline(seconds: Long) = splitDuration(seconds)

private fun dayLabel(index: Int, lastIndex: Int): String {
    if (index == lastIndex) return "今天"
    val calendar = Calendar.getInstance()
    calendar.add(Calendar.DAY_OF_YEAR, -(lastIndex - index))
    return when (calendar.get(Calendar.DAY_OF_WEEK)) {
        Calendar.MONDAY -> "周一"
        Calendar.TUESDAY -> "周二"
        Calendar.WEDNESDAY -> "周三"
        Calendar.THURSDAY -> "周四"
        Calendar.FRIDAY -> "周五"
        Calendar.SATURDAY -> "周六"
        else -> "周日"
    }
}

@Composable
private fun StatTile(
    label: String,
    value: String,
    unit: String,
    ink: Color,
    accent: Color,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier.clip(RoundedCornerShape(18.dp))
            .background(accent.copy(alpha = .07f))
            .padding(horizontal = 14.dp, vertical = 13.dp),
        verticalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        WindowText(label, ink.copy(alpha = .5f), 11, FontWeight.Medium, lineHeight = 15, maxLines = 1)
        Row(verticalAlignment = Alignment.Bottom) {
            WindowText(value, ink, 22, FontWeight.SemiBold, lineHeight = 26, maxLines = 1, softWrap = false)
            WindowText(unit, ink.copy(alpha = .5f), 11, FontWeight.Medium, lineHeight = 15,
                modifier = Modifier.padding(start = 2.dp, bottom = 3.dp))
        }
    }
}

@Composable
private fun ClearRow(ink: Color, accent: Color, interactive: Boolean, onClear: () -> Unit) {
    val source = remember { MutableInteractionSource() }
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        WindowText("只清空本地统计，不影响播放历史", ink.copy(alpha = .42f), 11,
            modifier = Modifier.weight(1f), lineHeight = 16)
        Box(
            Modifier.clip(RoundedCornerShape(50))
                .background(accent.copy(alpha = if (interactive) .12f else .06f))
                .springPress()
                .clickable(
                    interactionSource = source, indication = null,
                    enabled = interactive, role = Role.Button, onClickLabel = "清空统计", onClick = onClear,
                )
                .padding(horizontal = 16.dp, vertical = 8.dp),
        ) {
            WindowText("清空统计", if (interactive) accent else accent.copy(alpha = .4f), 13,
                FontWeight.Medium, lineHeight = 18)
        }
    }
}
