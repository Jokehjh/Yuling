// Batch download sheet: pick which queued tracks to fetch, then choose one quality and confirm.
package top.izuna.yuling

import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.Spring
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import top.izuna.yuling.bridge.FoliaBridge
import top.izuna.yuling.bridge.LibraryTrack
import top.izuna.yuling.spatial.sceneInk

/** Which list the sheet was opened from, only used for the subtitle line. */
internal data class BatchDownloadRequest(
    val tracks: List<LibraryTrack>,
    val sourceLabel: String,
)

@Composable
internal fun BatchDownloadSheet(
    request: BatchDownloadRequest?,
    bridge: FoliaBridge,
    dark: Boolean,
    onDismiss: () -> Unit,
) {
    var retained by remember { mutableStateOf(request) }
    if (request != null) retained = request
    val active = retained
    val visible = request != null

    val ink = sceneInk(dark)
    val accent = MaterialTheme.colorScheme.primary
    val context = LocalContext.current
    val haptics = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()

    val downloadables = remember(active) {
        active?.tracks.orEmpty().filter { it.provider.isNotBlank() && it.onlineId.isNotBlank() }
    }
    var selectedIds by remember(active) {
        mutableStateOf(downloadables.mapNotNull { it.onlineId }.toSet())
    }
    var quality by remember(active) {
        mutableStateOf(DownloadPreferences.defaultQuality(context).ifBlank { "high" })
    }
    var submitting by remember(active) { mutableStateOf(false) }
    val listState = rememberLazyListState()

    BackHandler(enabled = visible && !submitting, onBack = onDismiss)

    val chosen = downloadables.filter { it.onlineId in selectedIds }

    Box(Modifier.fillMaxSize().zIndex(7f)) {
        AnimatedVisibility(
            visible = visible,
            enter = fadeIn(tween(170)),
            exit = fadeOut(tween(150)),
        ) {
            Box(
                Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = if (dark) 0.52f else 0.30f))
                    .clickable(
                        indication = null,
                        interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() },
                    ) { if (!submitting) onDismiss() },
            )
        }
        AnimatedVisibility(
            visible = visible,
            enter = fadeIn(tween(160)) + scaleIn(
                spring(dampingRatio = 0.88f, stiffness = 420f),
                initialScale = 0.94f,
            ),
            exit = fadeOut(tween(130)) + scaleOut(tween(130), targetScale = 0.95f),
            modifier = Modifier.align(Alignment.Center),
        ) {
            Column(
                Modifier
                    .fillMaxWidth(0.92f)
                    .fillMaxHeight(0.82f)
                    .clip(RoundedCornerShape(26.dp))
                    .background(if (dark) Color(0xF21B1D23) else Color(0xFAFFFFFF))
                    .padding(horizontal = 18.dp, vertical = 18.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            "批量下载",
                            color = ink,
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.SemiBold,
                        )
                        Spacer(Modifier.height(3.dp))
                        Text(
                            "${active?.sourceLabel ?: "播放队列"} · 已选 ${chosen.size}/${downloadables.size}",
                            color = ink.copy(alpha = 0.55f),
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    PillButton("反选", accent, dark) {
                        val all = downloadables.mapNotNull { it.onlineId }.toSet()
                        selectedIds = if (chosen.size == downloadables.size) emptySet() else all
                        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                    }
                    Spacer(Modifier.width(8.dp))
                    SelectAllPill(
                        label = if (chosen.isEmpty()) "全选" else "取消全选",
                        accent = accent,
                        dark = dark,
                    ) {
                        selectedIds = if (chosen.isEmpty()) downloadables.mapNotNull { it.onlineId }.toSet() else emptySet()
                        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                    }
                }
                Spacer(Modifier.height(14.dp))
                LazyColumn(
                    state = listState,
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    items(downloadables, key = { it.onlineId + it.title }) { track ->
                        val checked = track.onlineId in selectedIds
                        val rowInteraction = remember { MutableInteractionSource() }
                        val rowPressed by rowInteraction.collectIsPressedAsState()
                        val rowScale by animateFloatAsState(
                            targetValue = if (rowPressed) 0.975f else 1f,
                            animationSpec = spring(dampingRatio = 0.55f, stiffness = Spring.StiffnessMediumLow),
                            label = "downloadRow",
                        )
                        Row(
                            Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(
                                    if (checked) accent.copy(alpha = if (dark) 0.20f else 0.10f)
                                    else ink.copy(alpha = 0.045f)
                                )
                                .graphicsLayer { scaleX = rowScale; scaleY = rowScale }
                                .clickable(
                                    interactionSource = rowInteraction,
                                    indication = null,
                                    role = Role.Checkbox,
                                ) {
                                    selectedIds = if (checked) selectedIds - track.onlineId
                                    else selectedIds + track.onlineId
                                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                }
                                .padding(horizontal = 12.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(
                                Modifier
                                    .size(22.dp)
                                    .clip(RoundedCornerShape(7.dp))
                                    .background(if (checked) accent else Color.Transparent)
                                    .then(
                                        if (checked) Modifier else Modifier
                                            .clip(RoundedCornerShape(7.dp))
                                            .background(ink.copy(alpha = 0.09f))
                                    ),
                                contentAlignment = Alignment.Center,
                            ) {
                                if (checked) {
                                    Text("✓", color = Color.White, style = MaterialTheme.typography.bodyMedium)
                                }
                            }
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text(
                                    track.title,
                                    color = ink,
                                    style = MaterialTheme.typography.bodyLarge,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                if (track.artist.isNotBlank()) {
                                    Text(
                                        track.artist,
                                        color = ink.copy(alpha = 0.55f),
                                        style = MaterialTheme.typography.bodySmall,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                    DownloadPreferences.qualityOptions.forEach { (id, label) ->
                        val picked = quality == id
                        val chipInteraction = remember { MutableInteractionSource() }
                        val pressed by chipInteraction.collectIsPressedAsState()
                        val chipScale by animateFloatAsState(
                            targetValue = if (pressed) 0.93f else 1f,
                            animationSpec = spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessMediumLow),
                            label = "qualityChip",
                        )
                        Box(
                            Modifier
                                .weight(1f)
                                .graphicsLayer { scaleX = chipScale; scaleY = chipScale }
                                .clip(CircleShape)
                                .background(
                                    if (picked) accent.copy(alpha = if (dark) 0.28f else 0.12f)
                                    else ink.copy(alpha = 0.055f)
                                )
                                .clickable(
                                    interactionSource = chipInteraction,
                                    indication = null,
                                    role = Role.RadioButton,
                                ) { quality = id }
                                .padding(vertical = 9.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                label,
                                color = if (picked) accent else ink.copy(alpha = 0.72f),
                                style = MaterialTheme.typography.labelSmall,
                                maxLines = 1,
                            )
                        }
                    }
                }
                Spacer(Modifier.height(16.dp))
                val cancelInteraction = remember { MutableInteractionSource() }
                val cancelPressed by cancelInteraction.collectIsPressedAsState()
                val cancelScale by animateFloatAsState(
                    targetValue = if (cancelPressed) 0.94f else 1f,
                    animationSpec = spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessMediumLow),
                    label = "cancel",
                )
                val downloadInteraction = remember { MutableInteractionSource() }
                val downloadPressed by downloadInteraction.collectIsPressedAsState()
                val downloadScale by animateFloatAsState(
                    targetValue = if (downloadPressed) 0.94f else 1f,
                    animationSpec = spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessMediumLow),
                    label = "download",
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        Modifier
                            .weight(1f)
                            .height(50.dp)
                            .graphicsLayer { scaleX = cancelScale; scaleY = cancelScale }
                            .clip(RoundedCornerShape(25.dp))
                            .background(ink.copy(alpha = 0.06f))
                            .clickable(
                                interactionSource = cancelInteraction,
                                indication = null,
                                enabled = !submitting,
                            ) { onDismiss() },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("取消", color = ink, style = MaterialTheme.typography.titleMedium)
                    }
                    Spacer(Modifier.width(12.dp))
                    Box(
                        Modifier
                            .weight(1.25f)
                            .height(50.dp)
                            .graphicsLayer { scaleX = downloadScale; scaleY = downloadScale }
                            .clip(RoundedCornerShape(25.dp))
                            .background(
                                if (chosen.isEmpty() || submitting) accent.copy(alpha = 0.35f)
                                else accent
                            )
                            .clickable(
                                interactionSource = downloadInteraction,
                                indication = null,
                                enabled = chosen.isNotEmpty() && !submitting,
                            ) {
                                submitting = true
                                val target = chosen
                                val picked = quality
                                val app = FoliaApp.from(context)
                                DownloadPreferences.setDefaultQuality(context, picked)
                                scope.launch {
                                    withContext(Dispatchers.IO) {
                                        var done = 0
                                        var failed = 0
                                        target.forEach { track ->
                                            val ok = runCatching {
                                                bridge.downloadOnlineTrack(track, picked)
                                                true
                                            }.getOrDefault(false)
                                            if (ok) done++ else failed++
                                            kotlinx.coroutines.delay(300)
                                        }
                                        withContext(Dispatchers.Main) {
                                            app.downloadVersion++
                                            Toast.makeText(
                                                context.applicationContext,
                                                if (failed == 0) "已加入下载：$done 首（${DownloadPreferences.qualityLabel(picked)}）"
                                                else "已加入 $done 首，$failed 首失败，可稍后重试",
                                                Toast.LENGTH_SHORT,
                                            ).show()
                                        }
                                    }
                                    submitting = false
                                    onDismiss()
                                }
                            },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            if (submitting) "正在加入…" else "下载 (${chosen.size})",
                            color = Color.White,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PillButton(label: String, accent: Color, dark: Boolean, enabled: Boolean = true, onClick: () -> Unit) {
    val ink = sceneInk(dark)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.92f else 1f,
        animationSpec = spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessMediumLow),
        label = "pill",
    )
    val tint by animateFloatAsState(
        targetValue = if (pressed) 0.16f else 0.07f,
        animationSpec = spring(dampingRatio = 0.8f, stiffness = Spring.StiffnessMedium),
        label = "pillTint",
    )
    Box(
        Modifier
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .clip(CircleShape)
            .background(ink.copy(alpha = tint))
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled,
                role = Role.Button,
                onClick = onClick,
            )
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        Text(label, color = if (enabled) accent else accent.copy(alpha = 0.4f), style = MaterialTheme.typography.labelLarge)
    }
}

/**
 * The select-all pill swaps its own label as the selection changes: empty -> 全选, non-empty -> 取消全选.
 * The container animates its width with a bouncy spring so the label change reads as a squash-and-grow.
 */
@Composable
private fun SelectAllPill(label: String, accent: Color, dark: Boolean, onClick: () -> Unit) {
    val ink = sceneInk(dark)
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.90f else 1f,
        animationSpec = spring(dampingRatio = 0.42f, stiffness = Spring.StiffnessMediumLow),
        label = "selectAllScale",
    )
    val tint by animateFloatAsState(
        targetValue = if (pressed) 0.16f else 0.07f,
        animationSpec = spring(dampingRatio = 0.8f, stiffness = Spring.StiffnessMedium),
        label = "selectAllTint",
    )
    Box(
        Modifier
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .animateContentSize(
                animationSpec = spring(
                    dampingRatio = 0.42f,
                    stiffness = Spring.StiffnessMediumLow,
                ),
            )
            .clip(CircleShape)
            .background(ink.copy(alpha = tint))
            .clickable(
                interactionSource = interaction,
                indication = null,
                role = Role.Button,
                onClick = onClick,
            )
            .padding(horizontal = 14.dp, vertical = 8.dp),
        contentAlignment = Alignment.Center,
    ) {
        AnimatedContent(
            targetState = label,
            transitionSpec = {
                (fadeIn(tween(180)) + scaleIn(spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessMediumLow), initialScale = 0.72f))
                    .togetherWith(fadeOut(tween(120)) + scaleOut(tween(120), targetScale = 0.72f))
            },
            label = "selectAllLabel",
        ) { text ->
            Text(
                text,
                color = accent,
                style = MaterialTheme.typography.labelLarge,
                maxLines = 1,
            )
        }
    }
}
