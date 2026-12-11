// Frosted playback queue sheet anchored directly above the expanded MusicBar.
package top.izuna.yuling

import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.sp
import androidx.compose.ui.unit.dp
import top.izuna.yuling.bridge.FoliaBridge
import top.izuna.yuling.bridge.LibraryTrack
import top.izuna.yuling.bridge.PlaybackSnapshot
import top.izuna.yuling.bridge.RepeatMode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt

/** Frosted queue sheet growing upward from the expanded MusicBar. */
@Composable
internal fun PlaybackQueueOverlay(
    open: Boolean,
    bridge: FoliaBridge,
    playback: PlaybackSnapshot,
    frost: FrostBackdrop,
    leftDp: Float,
    bottomDp: Float,
    widthDp: Float,
    maxHeightDp: Float,
    onDismiss: () -> Unit,
    onPlayIndex: (Int) -> Unit,
    onRemoveIndex: (Int) -> Unit,
    onCycleRepeat: () -> Unit,
) {
    // Reuse the exact Rust MotionKernel.bubble physics (DropSway, stretch, bounce, blur) as MusicBar/Settings.
    val motion = remember { CornerMotion(bottomOrigin = true, initiallyOpen = false, anchorShare = 0.5f) }
    var frame by remember { mutableIntStateOf(0) }
    var visible by remember { mutableStateOf(open) }
    LaunchedEffect(open) {
        if (open) visible = true
        var last = withFrameNanos { it }
        do {
            val moving = withFrameNanos { now ->
                val dt = ((now - last) / 1e9f).coerceIn(0f, 0.05f)
                last = now
                val active = motion.step(open, dt, false)
                frame++
                active
            }
        } while (moving)
        frame++
        if (!open) visible = false
    }
    if (!visible && !open) return
    val dark = LocalFoliaDark.current
    val colors = MaterialTheme.colorScheme
    val scope = rememberCoroutineScope()
    val listState = rememberLazyListState()
    val context = androidx.compose.ui.platform.LocalContext.current
    var historyMode by remember { mutableStateOf(false) }
    var historyStamp by remember { mutableIntStateOf(0) }
    val history by produceState<List<PlayHistory.Entry>>(emptyList(), open, historyMode, historyStamp) {
        if (!open || !historyMode) return@produceState
        value = withContext(Dispatchers.IO) { PlayHistory.list(context) }
    }

    val tracks by produceState<List<LibraryTrack>>(emptyList(), open, bridge, playback.queueGeneration, playback.queueLength) {
        if (!open) return@produceState
        value = withContext(Dispatchers.IO) { runCatching { bridge.queue() }.getOrDefault(emptyList()) }
    }

    LaunchedEffect(open, tracks.size) {
        if (open && playback.queueIndex in tracks.indices) {
            listState.scrollToItem((playback.queueIndex - 2).coerceAtLeast(0))
        }
    }

    if (open) BackHandler { onDismiss() }

    frame
    val p = motion.progress
    val sheetHeight = maxHeightDp.coerceIn(180f, 380f)
    motion.bounds(widthDp, sheetHeight, right = false, liveHeight = true)
    val r = motion.rect()
    val radius = motion.radius()
    val bubbleAlpha = if (open) 1f else (p * 5f).coerceIn(0f, 1f)
    val contentPose = motion.content(widthDp * 0.5f, sheetHeight * 0.5f)

    Box(Modifier.fillMaxSize()) {
        Box(
            Modifier.fillMaxSize()
                .background(Color.Black.copy(alpha = 0.18f * p))
                .then(if (open) Modifier.pointerInput(Unit) { detectTapGestures { onDismiss() } } else Modifier),
        )
        Box(
            Modifier.absoluteOffset {
                IntOffset(leftDp.dp.roundToPx(), (bottomDp - sheetHeight).dp.roundToPx())
            }.requiredWidth(widthDp.dp).requiredHeight(sheetHeight.dp)
                .graphicsLayer {
                    val blurPx = (motion.blur * 16.dp.toPx()).coerceAtLeast(0f)
                    val q = if (blurPx < 0.75f) 0f else (blurPx * 2f).roundToInt() * 0.5f
                    renderEffect = if (Build.VERSION.SDK_INT >= 31 && q > 0f) BlurEffect(q, q, TileMode.Decal) else null
                    alpha = bubbleAlpha
                },
        ) {
            Box(
                Modifier.offset(r.left.dp, r.top.dp)
                    .size(r.width.coerceAtLeast(1f).dp, r.height.coerceAtLeast(1f).dp)
                    .pointerInput(Unit) { detectTapGestures { } },
            ) {
                Column(
                    Modifier.requiredWidth(widthDp.dp)
                        .requiredHeight(sheetHeight.dp)
                        .graphicsLayer {
                            translationX = contentPose.x.dp.toPx() - r.left.dp.toPx()
                            translationY = contentPose.y.dp.toPx() - r.top.dp.toPx()
                            scaleX = contentPose.scale
                            scaleY = contentPose.scale
                            alpha = contentPose.alpha
                        }
                        .padding(horizontal = 10.dp, vertical = 10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    // Panel 1 of 2: the floating header strip.
                    Box(
                        Modifier.fillMaxWidth()
                            .clip(RoundedCornerShape(24.dp))
                            .frostedBackdrop(frost, dark)
                            .pointerInput(Unit) { detectTapGestures { } }
                            .padding(horizontal = 12.dp, vertical = 9.dp),
                    ) {
                    Row(
                        Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        QueueSegmented(
                            historyMode = historyMode,
                            queueCount = tracks.size,
                            historyCount = history.size,
                            colors = colors,
                            onSelect = { goHistory -> historyMode = goHistory },
                        )
                        Spacer(Modifier.width(10.dp))
                        RepeatModePill(
                            mode = playback.repeatMode,
                            modifier = Modifier.weight(1f),
                            onClick = onCycleRepeat,
                        )
                        if (!historyMode) {
                            if (tracks.any { it.provider.isNotBlank() && it.onlineId.isNotBlank() }) {
                                SheetPill("下载", colors, modifier = Modifier.weight(1f)) { requestQueueDownload(context, bridge, tracks) }
                            }
                        } else {
                            SheetPill("清空", colors, modifier = Modifier.weight(1f)) {
                                PlayHistory.clear(context)
                                historyStamp++
                            }
                        }
                        if (playback.queueIndex in tracks.indices) {
                            SheetPill("定位", colors, primary = true, modifier = Modifier.weight(1f)) {
                                scope.launch {
                                    listState.animateScrollToItem((playback.queueIndex - 1).coerceAtLeast(0))
                                }
                            }
                        }
                        Box(
                            Modifier.size(34.dp)
                                .clip(CircleShape)
                                .springPress().clickable(role = Role.Button, onClickLabel = "关闭队列", onClick = onDismiss),
                            contentAlignment = Alignment.Center,
                        ) {
                            CloseGlyph(colors.onSurfaceVariant, Modifier.size(14.dp))
                        }
                    }
                    }

                    // Panel 2 of 2: the scrolling list.
                    Box(
                        Modifier.fillMaxWidth()
                            .weight(1f)
                            .clip(RoundedCornerShape(24.dp))
                            .frostedBackdrop(frost, dark)
                            .pointerInput(Unit) { detectTapGestures { } },
                    ) {
                    if (historyMode) {
                        if (history.isEmpty()) {
                            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                                Text("还没有播放记录", color = colors.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
                            }
                        } else {
                            LazyColumn(
                                modifier = Modifier.fillMaxSize().padding(6.dp),
                                verticalArrangement = Arrangement.spacedBy(2.dp),
                            ) {
                                itemsIndexed(history, key = { _, e -> e.key + e.playedAt }) { _, entry ->
                                    Row(
                                        Modifier.fillMaxWidth()
                                            .clip(RoundedCornerShape(18.dp))
                                            .springPress().clickable(role = Role.Button, onClickLabel = "播放历史曲目") {
                                                scope.launch {
                                                    withContext(Dispatchers.IO) {
                                                        runCatching { bridge.playTracks(listOf(entry.toTrack()), 0) }
                                                    }
                                                }
                                            }
                                            .padding(horizontal = 12.dp, vertical = 13.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    ) {
                                        Column(Modifier.weight(1f)) {
                                            Text(
                                                entry.title,
                                                color = colors.onSurface.copy(alpha = 0.95f),
                                                style = MaterialTheme.typography.bodyLarge,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                            if (entry.artist.isNotBlank()) {
                                                Text(
                                                    entry.artist,
                                                    color = colors.onSurfaceVariant,
                                                    style = MaterialTheme.typography.bodyMedium,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                )
                                            }
                                        }
                                        Text(
                                            if (entry.provider.isBlank()) "本地" else entry.provider,
                                            color = colors.onSurfaceVariant.copy(alpha = 0.7f),
                                            style = MaterialTheme.typography.labelSmall,
                                        )
                                    }
                                }
                            }
                        }
                    } else if (tracks.isEmpty()) {
                        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            Text("播放队列为空", color = colors.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
                        }
                    } else {
                        LazyColumn(
                            state = listState,
                            modifier = Modifier.fillMaxSize().padding(6.dp),
                            verticalArrangement = Arrangement.spacedBy(2.dp),
                        ) {
                            itemsIndexed(tracks, key = { idx, t -> "${t.provider}:${t.onlineId}:${t.id}:$idx" }) { index, track ->
                                val current = index == playback.queueIndex
                                Row(
                                    Modifier.fillMaxWidth()
                                        .clip(RoundedCornerShape(18.dp))
                                        .background(if (current) colors.primary.copy(alpha = 0.13f) else Color.Transparent)
                                        .clickable { onPlayIndex(index) }
                                        .padding(horizontal = 12.dp, vertical = 13.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Box(Modifier.width(26.dp), contentAlignment = Alignment.Center) {
                                        if (current) {
                                            Box(Modifier.size(9.dp).clip(CircleShape).background(colors.primary))
                                        } else {
                                            Text(
                                                "${index + 1}",
                                                color = colors.onSurfaceVariant.copy(alpha = 0.62f),
                                                style = MaterialTheme.typography.labelMedium,
                                            )
                                        }
                                    }
                                    Column(Modifier.weight(1f)) {
                                        Text(
                                            track.title,
                                            color = if (current) colors.primary else colors.onSurface.copy(alpha = 0.95f),
                                            style = MaterialTheme.typography.bodyLarge,
                                            fontWeight = if (current) FontWeight.SemiBold else FontWeight.Normal,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                        if (track.artist.isNotBlank()) {
                                            Text(
                                                track.artist,
                                                color = colors.onSurfaceVariant,
                                                style = MaterialTheme.typography.bodyMedium,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                        }
                                    }
                                    if (track.provider.isNotBlank() && track.onlineId.isNotBlank()) {
                                        val ctx = androidx.compose.ui.platform.LocalContext.current
                                        Box(
                                            Modifier.size(34.dp)
                                                .clip(CircleShape)
                                                .springPress().clickable(role = Role.Button, onClickLabel = "下载") {
                                                    requestOnlineTrackDownload(ctx, bridge, track)
                                                },
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            androidx.compose.foundation.Canvas(Modifier.size(15.dp)) {
                                                val ink = colors.onSurfaceVariant.copy(alpha = 0.78f)
                                                val stroke = 1.6.dp.toPx()
                                                val cx = size.width * 0.5f
                                                drawLine(ink, Offset(cx, size.height * 0.12f), Offset(cx, size.height * 0.68f), stroke, StrokeCap.Round)
                                                drawLine(ink, Offset(cx - size.width * 0.24f, size.height * 0.46f), Offset(cx, size.height * 0.70f), stroke, StrokeCap.Round)
                                                drawLine(ink, Offset(cx + size.width * 0.24f, size.height * 0.46f), Offset(cx, size.height * 0.70f), stroke, StrokeCap.Round)
                                                drawLine(ink, Offset(size.width * 0.16f, size.height * 0.88f), Offset(size.width * 0.84f, size.height * 0.88f), stroke, StrokeCap.Round)
                                            }
                                        }
                                    }
                                    Box(
                                        Modifier.size(34.dp)
                                            .clip(CircleShape)
                                            .springPress().clickable(role = Role.Button, onClickLabel = "移除") { onRemoveIndex(index) },
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        CloseGlyph(colors.onSurfaceVariant.copy(alpha = 0.8f), Modifier.size(13.dp))
                                    }
                                }
                            }
                        }
                    }
                    }
                }
            }
            }
        }
    }

/** Left capsule of the queue header: 队列 · N and 历史 share one pill, highlight springs across. */
@Composable
private fun QueueSegmented(
    historyMode: Boolean,
    queueCount: Int,
    historyCount: Int,
    colors: androidx.compose.material3.ColorScheme,
    onSelect: (Boolean) -> Unit,
) {
    val density = LocalDensity.current
    var rawX by remember { mutableStateOf(listOf(0f, 0f)) }
    var rawW by remember { mutableStateOf(listOf(0, 0)) }
    var rowX by remember { mutableStateOf<Float?>(null) }
    val cells by remember {
        derivedStateOf {
            val base = rowX
            if (base == null) listOf(0 to 0, 0 to 0)
            else listOf(
                (rawX[0] - base).roundToInt() to rawW[0],
                (rawX[1] - base).roundToInt() to rawW[1],
            )
        }
    }
    val slideX = remember { Animatable(0f) }
    val slideW = remember { Animatable(0f) }
    val (pressMod, pressSource) = rememberPressModifier(pressedScale = 0.95f)
    LaunchedEffect(historyMode, cells) {
        val (left, width) = cells[if (historyMode) 1 else 0]
        if (width == 0) return@LaunchedEffect
        kotlinx.coroutines.coroutineScope {
            launch { slideX.animateTo(left.toFloat(), spring(dampingRatio = 0.42f, stiffness = Spring.StiffnessLow)) }
            launch { slideW.animateTo(width.toFloat(), spring(dampingRatio = 0.42f, stiffness = Spring.StiffnessLow)) }
        }
    }
    Box(
        Modifier
            .then(pressMod)
            .clip(RoundedCornerShape(50))
            .background(colors.onSurface.copy(alpha = 0.05f))
            .clickable(interactionSource = pressSource, indication = null) { onSelect(!historyMode) }
            .padding(3.dp),
    ) {
        Box(
            Modifier
                .offset { IntOffset(slideX.value.toInt(), 0) }
                .width(with(density) { slideW.value.toDp() })
                .height(40.dp)
                .clip(RoundedCornerShape(50))
                .background(colors.primary.copy(alpha = 0.15f)),
        )
        Row(
            Modifier.onGloballyPositioned { rowX = it.positionInRoot().x },
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                if (historyMode) "队列" else "队列 · $queueCount",
                fontSize = 16.sp,
                color = if (!historyMode) colors.primary else colors.onSurface.copy(alpha = 0.72f),
                modifier = Modifier
                    .onGloballyPositioned { c ->
                        val x = c.positionInRoot().x
                        if (rawX[0] != x) rawX = listOf(x, rawX[1])
                        if (rawW[0] != c.size.width) rawW = listOf(c.size.width, rawW[1])
                    }
                    .padding(horizontal = 20.dp, vertical = 8.dp),
            )
            Text(
                if (historyMode) "历史 · $historyCount" else "历史",
                fontSize = 16.sp,
                color = if (historyMode) colors.primary else colors.onSurface.copy(alpha = 0.72f),
                modifier = Modifier
                    .onGloballyPositioned { c ->
                        val x = c.positionInRoot().x
                        if (rawX[1] != x) rawX = listOf(rawX[0], x)
                        if (rawW[1] != c.size.width) rawW = listOf(rawW[0], c.size.width)
                    }
                    .padding(horizontal = 20.dp, vertical = 8.dp),
            )
        }
    }
}

/** Rounded action used by the queue header (下载 / 清空 / 定位). */
@Composable
private fun SheetPill(
    label: String,
    colors: androidx.compose.material3.ColorScheme,
    primary: Boolean = false,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Box(
        modifier
            .clip(RoundedCornerShape(50))
            .background(if (primary) colors.primary.copy(alpha = 0.15f) else colors.onSurface.copy(alpha = 0.06f))
            .springPress().clickable(role = Role.Button, onClickLabel = label, onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 9.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            label,
            color = if (primary) colors.primary else colors.onSurface.copy(alpha = 0.86f),
            fontSize = 16.sp,
            maxLines = 1,
        )
    }
}

// Animated pill for cycling Off / All / One / Shuffle playback modes with zero-latency optimistic UI.
@Composable
internal fun RepeatModePill(
    mode: RepeatMode,
    enabled: Boolean = true,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    var displayMode by remember { mutableStateOf(mode) }
    var optimisticAt by remember { mutableLongStateOf(0L) }
    LaunchedEffect(mode) {
        val elapsed = android.os.SystemClock.uptimeMillis() - optimisticAt
        if (elapsed > 450L || mode == displayMode) {
            displayMode = mode
        }
    }
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val pressScale by animateFloatAsState(
        targetValue = if (pressed) 0.93f else 1f,
        animationSpec = spring(dampingRatio = 0.72f, stiffness = 620f),
        label = "repeatPressScale",
    )
    val highlighted = displayMode != RepeatMode.OFF
    val bgColor by animateColorAsState(
        targetValue = if (highlighted) colors.primary.copy(alpha = 0.14f) else colors.onSurface.copy(alpha = 0.08f),
        animationSpec = tween(200),
        label = "repeatBg",
    )
    val textColor by animateColorAsState(
        targetValue = if (highlighted) colors.primary else colors.onSurfaceVariant,
        animationSpec = tween(200),
        label = "repeatText",
    )
    Box(
        modifier
            .graphicsLayer { scaleX = pressScale; scaleY = pressScale }
            .clip(CircleShape)
            .background(bgColor)
            .springPress().clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled,
                role = Role.Button,
                onClickLabel = "切换播放模式",
            ) {
                optimisticAt = android.os.SystemClock.uptimeMillis()
                displayMode = when (displayMode) {
                    RepeatMode.OFF -> RepeatMode.ALL
                    RepeatMode.ALL -> RepeatMode.ONE
                    RepeatMode.ONE -> RepeatMode.SHUFFLE
                    RepeatMode.SHUFFLE -> RepeatMode.OFF
                }
                onClick()
            }
            .padding(horizontal = 18.dp, vertical = 9.dp),
        contentAlignment = Alignment.Center,
    ) {
        AnimatedContent(
            targetState = displayMode,
            contentAlignment = Alignment.Center,
            transitionSpec = {
                (slideInVertically(tween(180)) { it / 2 } + fadeIn(tween(180)))
                    .togetherWith(slideOutVertically(tween(140)) { -it / 2 } + fadeOut(tween(140)))
                    .using(
                        SizeTransform(clip = true) { _, _ ->
                            spring(dampingRatio = 0.84f, stiffness = 460f)
                        },
                    )
            },
            label = "repeatLabel",
        ) { target ->
            val label = when (target) {
                RepeatMode.OFF -> "顺序"
                RepeatMode.ALL -> "列表循环"
                RepeatMode.ONE -> "单曲循环"
                RepeatMode.SHUFFLE -> "随机播放"
            }
            Text(
                label,
                color = textColor,
                fontSize = 16.sp,
                fontWeight = if (target != RepeatMode.OFF) FontWeight.SemiBold else FontWeight.Medium,
                maxLines = 1,
                softWrap = false,
            )
        }
    }
}

@Composable
internal fun QueueGlyph(color: Color, modifier: Modifier = Modifier) {
    Canvas(modifier) {
        val w = size.minDimension * 0.12f
        val x0 = size.width * 0.16f
        val x1 = size.width * 0.84f
        drawLine(color, Offset(x0, size.height * 0.28f), Offset(x1, size.height * 0.28f), w, StrokeCap.Round)
        drawLine(color, Offset(x0, size.height * 0.52f), Offset(x1, size.height * 0.52f), w, StrokeCap.Round)
        drawLine(color, Offset(x0, size.height * 0.76f), Offset(size.width * 0.62f, size.height * 0.76f), w, StrokeCap.Round)
    }
}
