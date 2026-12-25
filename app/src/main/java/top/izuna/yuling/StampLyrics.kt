package top.izuna.yuling

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.withFrameNanos
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import top.izuna.yuling.bridge.FoliaBridge
import top.izuna.yuling.bridge.MonetTickerLine
import top.izuna.yuling.bridge.PlaybackSnapshot
import top.izuna.yuling.bridge.TransportState
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * 邮票样式：蓝色天空纸面、右上角齿孔邮票、宋体歌词。
 * 当前正在唱的那一行整行粉紫横向渐变，唱过的行退回墨黑，未唱的行越远越淡。
 */
internal data class StampOptions(
    val fontScale: Float = 1f,
    val fontScaleWide: Float = 1f,
    /** 已唱歌词颜色，空串用莫奈默认（主题 primary）。 */
    val sungColor: String = "",
    /** 未唱歌词颜色，空串用莫奈默认（主题次要色）。 */
    val unsungColor: String = "",
)

private val STAMP_INK = Color(0xFF26313B)
private val STAMP_TITLE = Color(0xFF20272E)
private val STAMP_ARTIST = Color(0xFF66737F)

@Composable
internal fun StampLyrics(
    bridge: FoliaBridge,
    playback: PlaybackSnapshot,
    options: StampOptions,
    onStatus: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val source = playback.artSource()
    var cover by remember(source?.owner) { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(source) {
        val next = source?.let { art ->
            bridge.readArtwork(art) { bytes -> decodeCover(bytes, 768) }
        }
        cover = next
    }
    val lines = rememberStampLines(bridge, source?.owner, onStatus)
    // 播放位置：快照（250ms 一次）只做锚点，帧循环按涨落插值，误差逐帧摊平，
    // 这样既不会卡在快照粒度上一格一格跳，换新快照那一刻画面也不会往回跳。
    val clock = remember { mutableLongStateOf((playback.positionSeconds * 1000).toLong()) }
    var current by remember(lines) { mutableIntStateOf(0) }
    // 已经唱完的行号上限：一行唱完就永久退到后面去，不再整行挂着高亮。
    var sungUpTo by remember(lines) { mutableIntStateOf(-1) }
    val snapSeconds by rememberUpdatedState(playback.positionSeconds)
    val playing = playback.state == TransportState.PLAYING
    LaunchedEffect(playing, playback.trackId, lines.size) {
        clock.longValue = (snapSeconds * 1000).toLong()
        current = lines.indexOfLast { it.startMs <= clock.longValue }.coerceAtLeast(0)
        sungUpTo = -1
        if (!playing) return@LaunchedEffect
        var anchorMs = snapSeconds * 1000.0
        var anchorAt = withFrameNanos { it }
        var lastSnap = snapSeconds
        var correction = 0.0
        while (true) {
            withFrameNanos { now ->
                if (snapSeconds != lastSnap) {
                    val predicted = anchorMs + (now - anchorAt) / 1_000_000.0 + correction
                    val jump = snapSeconds * 1000.0 - predicted
                    anchorMs = snapSeconds * 1000.0
                    anchorAt = now
                    lastSnap = snapSeconds
                    if (abs(jump) > 1500.0) {
                        // 拖了进度条：直接对齐，不要平滑追。
                        correction = 0.0
                        clock.longValue = snapSeconds.times(1000).toLong().coerceAtLeast(0L)
                        sungUpTo = -1
                    } else {
                        correction = jump.coerceIn(-300.0, 300.0)
                    }
                }
                val predicted = anchorMs + (now - anchorAt) / 1_000_000.0
                correction *= 0.85
                // 播放中位置只许往前，一秒都不许回退，否则逐字会来回闪。
                val next = (predicted + correction).toLong().coerceAtLeast(0L)
                if (next > clock.longValue) clock.longValue = next
                // 歌词还没加载出来 / 空行时列表是空的，绝不能去取下标。
                if (lines.isEmpty()) {
                    if (current != 0) current = 0
                    if (sungUpTo != -1) sungUpTo = -1
                    clock.longValue = 0L
                    return@withFrameNanos
                }
                val index = lines.indexOfLast { it.startMs <= clock.longValue }
                    .coerceIn(0, lines.lastIndex)
                if (index != current) current = index
                val lineEnd = lines[index].endMs.coerceAtLeast(lines[index].startMs + 300L)
                if (clock.longValue >= lineEnd && sungUpTo < index) sungUpTo = index
            }
        }
    }
    // 默认跟着莫奈（日光素白）走：已唱 #1C1917、未唱 #8A8785。
    val sungColor = remember(options.sungColor) {
        parseLyricColor(options.sungColor)?.let { Color(it) } ?: Color(0xFF1C1917)
    }
    val unsungColor = remember(options.unsungColor) {
        parseLyricColor(options.unsungColor)?.let { Color(it) } ?: Color(0xFF8A8785)
    }

    BoxWithConstraints(modifier.fillMaxSize()) {
        // 以 393dp 为标准宽等比缩放，横竖屏都不散架。
        val screenW = maxWidth
        val screenH = maxHeight
        // 横竖屏各一套比例：竖屏照莫奈，横屏按短边折算，行距收一档省空间。
        val landscape = screenW.value > screenH.value * 1.15f
        val fontBase = if (landscape) screenH.value * 0.74f else screenW.value
        val unit = fontBase / 393f
        // 竖屏与横屏各记一份字号，互不同步。
        val rawScale = if (landscape) options.fontScaleWide else options.fontScale
        val safeScale = rawScale.takeIf { it.isFinite() && it > 0.25f } ?: 1f
        val lyricSp = ((if (landscape) 20f else 22f) * unit * safeScale).coerceIn(11f, 40f)
        val rowH = lyricSp * (if (landscape) 2.25f else 2.9f)
        val sidePad = screenW * (if (landscape) 0.055f else 0.05f)
        val lyricWidth = screenW * (if (landscape) 0.66f else 0.72f)
        val lyricTop = screenH * (if (landscape) 0.12f else 0.13f)
        val currentLineY = screenH * (if (landscape) 0.34f else 0.215f)
        val titleSp = ((if (landscape) 15f else 18.5f) * unit).coerceIn(12f, 26f)
        val density = LocalDensity.current
        val rowPx = with(density) { rowH.dp.toPx() }
        val midPx = with(density) { currentLineY.toPx() }
        val areaTopPx = with(density) { lyricTop.toPx() }
        val bottomPx = with(density) { (screenH * (if (landscape) 0.185f else 0.1f)).toPx() }
        val screenHPx = with(density) { screenH.toPx() }

        StampBackdrop(Modifier.fillMaxSize(), landscape = landscape)

        Column(
            Modifier
                .align(Alignment.TopStart)
                .padding(start = sidePad, top = screenH * (if (landscape) 0.075f else 0.125f)),
        ) {
            BasicText(
                playback.title.ifBlank { "未知曲目" },
                style = TextStyle(
                    color = STAMP_TITLE,
                    fontSize = titleSp.sp,
                    lineHeight = (titleSp * 1.28f).sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Serif,
                ),
                maxLines = if (landscape) 1 else 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.width(screenW * (if (landscape) 0.46f else 0.6f)),
            )
            if (playback.artist.isNotBlank()) {
                Box(Modifier.padding(top = (if (landscape) 4f else 7f).dp * unit)) {
                    BasicText(
                        playback.artist,
                        style = TextStyle(
                            color = STAMP_ARTIST,
                            fontSize = (11.8f * unit).coerceIn(9f, 16f).sp,
                            fontFamily = FontFamily.Serif,
                        ),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.width(screenW * (if (landscape) 0.4f else 0.5f)),
                    )
                }
            }
        }

        StampMark(
            cover = cover,
            user = playback.artist.ifBlank { "YULING" }.take(14),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(
                    end = screenW * (if (landscape) 0.04f else 0.05f),
                    top = screenH * (if (landscape) 0.06f else 0.05f),
                )
                .size(if (landscape) screenH * 0.3f else screenW * 0.235f),
        )

        // 歌词：按可用宽度折行量高，再按累积高度排布。当前行加粗清晰，其余按距离变淡、变糊。
        val measurer = rememberTextMeasurer()
        val lyricStyle = remember(lyricSp) {
            TextStyle(
                fontSize = lyricSp.sp,
                lineHeight = (lyricSp * 1.36f).sp,
                fontFamily = FontFamily.Serif,
                fontWeight = FontWeight.Normal,
            )
        }
        val boldStyle = remember(lyricStyle) { lyricStyle.copy(fontWeight = FontWeight.Bold) }
        val dimStyle = remember(boldStyle, unsungColor) { boldStyle.copy(color = unsungColor) }
        val widthPx = with(density) { lyricWidth.toPx() }.roundToInt().coerceAtLeast(1)
        val layouts = remember(lines, lyricStyle, widthPx) {
            lines.map { measurer.measure(it.text.ifBlank { "♪" }, lyricStyle, constraints = Constraints(maxWidth = widthPx)) }
        }
        val dimLayouts = remember(lines, dimStyle, widthPx) {
            lines.map { measurer.measure(it.text.ifBlank { "♪" }, dimStyle, constraints = Constraints(maxWidth = widthPx)) }
        }
        val litLayouts = remember(lines, boldStyle, sungColor, widthPx) {
            lines.map { measurer.measure(it.text.ifBlank { "♪" }, boldStyle.copy(color = sungColor), constraints = Constraints(maxWidth = widthPx)) }
        }
        val lineGapPx = with(density) { (lyricSp * 1.45f).dp.toPx() }
        val tops = remember(layouts, lineGapPx) {
            FloatArray(layouts.size).also { arr ->
                var y = 0f
                layouts.forEachIndexed { i, layout ->
                    arr[i] = y
                    y += layout.size.height + lineGapPx
                }
            }
        }
        val curTop = tops.getOrElse(current) { 0f }
        val curHeight = layouts.getOrNull(current)?.size?.height?.toFloat() ?: (lyricSp * 1.36f)
        // 换行整列上移：短促的 ease-out，跟视频一样一顿就到位。
        val shift by animateFloatAsState(
            targetValue = midPx - (curTop + curHeight * 0.5f),
            animationSpec = tween(durationMillis = 260, easing = FastOutSlowInEasing),
            label = "stampLineShift",
        )
        if (lines.isEmpty()) {
            BasicText(
                "歌词加载中…",
                style = TextStyle(
                    color = STAMP_ARTIST.copy(alpha = 0.7f),
                    fontSize = (12f * unit).coerceIn(10f, 18f).sp,
                    fontFamily = FontFamily.Serif,
                ),
                modifier = Modifier
                    .offset(x = sidePad, y = with(density) { midPx.toDp() })
                    .width(lyricWidth),
            )
        }
        val textLeft = with(density) { sidePad.toPx() }
        // 唱过的行往后糊、往后淡；还没唱的保持清晰灰；只有正在唱的这一行是实的。
        val farTopPx = with(density) { (screenH * 0.12f).toPx() }
        Canvas(
            Modifier
                .align(Alignment.TopStart)
                .offset(y = screenH * 0.12f)
                .fillMaxWidth()
                .height(screenH * 0.86f)
                .blur(5.dp),
        ) {
            layouts.forEachIndexed { index, layout ->
                if (index == current && index > sungUpTo) return@forEachIndexed
                val sung = index <= sungUpTo
                val d = if (sung) sungUpTo - index else index - current
                if (if (sung) d < 2 else d < 3) return@forEachIndexed
                val top = tops[index] + shift - farTopPx
                val h = layout.size.height.toFloat()
                if (top + h < areaTopPx - farTopPx || top > screenHPx - bottomPx - farTopPx) return@forEachIndexed
                val alpha = if (sung) {
                    when (d) {
                        2 -> 0.6f
                        3 -> 0.45f
                        else -> 0.3f
                    }
                } else {
                    when (d) {
                        3 -> 0.55f
                        4 -> 0.42f
                        else -> 0.28f
                    }
                }
                drawText(layout, color = (if (sung) sungColor else unsungColor).copy(alpha = alpha), topLeft = Offset(textLeft, top))
            }
        }
        // 刚唱完的一两行：轻轻糊一层，比清晰层虚一点。
        Canvas(
            Modifier
                .align(Alignment.TopStart)
                .fillMaxWidth()
                .height(screenH)
                .blur(3.dp),
        ) {
            layouts.forEachIndexed { index, layout ->
                if (index == current && index > sungUpTo) return@forEachIndexed
                if (index > sungUpTo) return@forEachIndexed
                val d = sungUpTo - index
                if (d > 1) return@forEachIndexed
                val top = tops[index] + shift
                val h = layout.size.height.toFloat()
                if (top + h < areaTopPx || top > screenHPx - bottomPx) return@forEachIndexed
                drawText(layout, color = sungColor.copy(alpha = if (d == 0) 0.86f else 0.74f), topLeft = Offset(textLeft, top))
            }
        }
        // 还没唱到的下一行：清晰，只压一档灰。
        Canvas(
            Modifier
                .align(Alignment.TopStart)
                .fillMaxWidth()
                .height(screenH),
        ) {
            val index = current + 1
            if (index < layouts.size && index > sungUpTo) {
                val layout = layouts[index]
                val top = tops[index] + shift
                val h = layout.size.height.toFloat()
                if (top + h >= areaTopPx && top <= screenHPx - bottomPx) {
                    drawText(layout, color = unsungColor.copy(alpha = 0.92f), topLeft = Offset(textLeft, top))
                }
            }
        }
        // 正在唱的这一行：唱到哪儿黑到哪儿，唱完就退场。
        Canvas(
            Modifier
                .align(Alignment.TopStart)
                .fillMaxWidth()
                .height(screenH),
        ) {
            val index = current
            if (index <= sungUpTo) return@Canvas
            val dim = dimLayouts.getOrNull(index) ?: return@Canvas
            val lit = litLayouts.getOrNull(index) ?: return@Canvas
            val top = tops.getOrNull(index)?.plus(shift) ?: return@Canvas
            val h = layouts.getOrNull(index)?.size?.height?.toFloat() ?: return@Canvas
            if (top + h < areaTopPx || top > screenHPx - bottomPx) return@Canvas
            drawSungLine(
                dim = dim,
                lit = lit,
                line = lines[index],
                positionMs = clock.longValue,
                top = top,
                left = textLeft,
                widthPx = widthPx,
                amp = with(density) { (lyricSp * 0.07f).dp.toPx() },
            )
        }

        StampSpectrum(
            Modifier
                .align(Alignment.BottomStart)
                .fillMaxWidth()
                .size(screenW, screenH * (if (landscape) 0.17f else 0.095f)),
            unit = unit,
        )
    }
}

/** 天空纸面：纵向 1:1 的抖动窄条位图，上下不缩放所以发不糊，抖动把色带打散；折痕和邮戳仍然用矢量画。 */
@Composable
private fun StampBackdrop(modifier: Modifier, landscape: Boolean) {
    Box(modifier) {
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val hPx = with(LocalDensity.current) { maxHeight.toPx().roundToInt().coerceIn(2, 8192) }
            val sky = remember(hPx) { skyPaperBitmap(hPx) }
            Canvas(Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            drawImage(
                sky,
                dstSize = IntSize(size.width.roundToInt().coerceAtLeast(1), hPx),
            )
            drawRect(
                brush = Brush.verticalGradient(
                    colors = listOf(Color(0x006D8AA2), Color(0x386D8AA2)),
                    startY = h * 0.86f,
                    endY = h,
                ),
            )
            // 折痕 + 半个更大的邮戳。
            rotate(degrees = if (landscape) -14f else -18f, pivot = Offset(w, h * 0.03f)) {
                repeat(3) { i ->
                    val y = h * (0.012f + i * (if (landscape) 0.03f else 0.016f))
                    drawLine(
                        color = Color(0xFF5B7186).copy(alpha = 0.16f),
                        start = Offset(w * (if (landscape) 0.7f else 0.58f), y),
                        end = Offset(w * 1.02f, y + h * 0.006f),
                        strokeWidth = 1.6f.dp.toPx(),
                    )
                }
            }
            drawPostmark(
                center = Offset(w * 0.965f, h * (if (landscape) 0.02f else 0.048f)),
                radius = if (landscape) h * 0.2f else w * 0.155f,
                color = Color(0xFF5B7186).copy(alpha = 0.12f),
            )
            }
        }
    }
}

/** 天空竖向渐变：宽 2px、高等于屏幕像素，绘制时纵向 1:1 不缩放；每行带抖动，色阶不会成条。 */
private fun skyPaperBitmap(h: Int): ImageBitmap {
    val w = 2
    val bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
    val paint = android.graphics.Paint().apply {
        isDither = true
        shader = android.graphics.LinearGradient(
            0f, 0f, 0f, h.toFloat(),
            intArrayOf(SKY_TOP, SKY_A, SKY_B, SKY_C, SKY_BOTTOM),
            floatArrayOf(0f, 0.26f, 0.52f, 0.76f, 1f),
            android.graphics.Shader.TileMode.CLAMP,
        )
    }
    android.graphics.Canvas(bmp).drawRect(0f, 0f, w.toFloat(), h.toFloat(), paint)
    return bmp.asImageBitmap()
}

private const val SKY_TOP = 0xFFE9F2F7.toInt()
private const val SKY_A = 0xFFD8E7EF.toInt()
private const val SKY_B = 0xFFBED4E2.toInt()
private const val SKY_C = 0xFF9FBACD.toInt()
private const val SKY_BOTTOM = 0xFF86A0B4.toInt()

/** 半透明圆形邮戳：双环、中间一颗星、环里几段小字。 */
private fun DrawScope.drawPostmark(center: Offset, radius: Float, color: Color) {
    drawCircle(color, radius, center, style = Stroke(width = radius * 0.06f))
    drawCircle(color, radius * 0.82f, center, style = Stroke(width = radius * 0.03f))
    val star = Path()
    val r = radius * 0.3f
    repeat(10) { i ->
        val a = Math.toRadians(-90.0 + i * 36.0)
        val rr = if (i % 2 == 0) r else r * 0.44f
        val x = center.x + (Math.cos(a) * rr).toFloat()
        val y = center.y + (Math.sin(a) * rr).toFloat()
        if (i == 0) star.moveTo(x, y) else star.lineTo(x, y)
    }
    star.close()
    drawPath(star, color)
}

/** 右上角邮票：白齿孔边、内嵌封面、轻微倾斜加投影，左下压一枚邮戳。 */
@Composable
private fun StampMark(cover: ImageBitmap?, user: String, modifier: Modifier) {
    Box(modifier.rotate(-4f)) {
        Canvas(
            Modifier
                .fillMaxSize()
                .shadow(12.dp)
                .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen },
        ) {
            drawRect(Color(0xFFFFFDF8))
            // 沿四条边挖半圆缺口，就是邮票的齿孔。
            val tooth = size.width / 13f
            val r = tooth * 0.42f
            for (i in 0 until 13) {
                val c = (i + 0.5f) * tooth
                drawCircle(Color.Transparent, r, Offset(c, 0f), blendMode = BlendMode.Clear)
                drawCircle(Color.Transparent, r, Offset(c, size.height), blendMode = BlendMode.Clear)
                drawCircle(Color.Transparent, r, Offset(0f, c), blendMode = BlendMode.Clear)
                drawCircle(Color.Transparent, r, Offset(size.width, c), blendMode = BlendMode.Clear)
            }
        }
        val inset = with(LocalDensity.current) { 5.dp }
        Box(
            Modifier
                .fillMaxSize()
                .padding(inset)
                .clip(androidx.compose.foundation.shape.RoundedCornerShape(1.dp))
                .background(Color(0xFFB9CDDB)),
        ) {
            if (cover != null) {
                Image(
                    bitmap = cover,
                    contentDescription = null,
                    contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }
        // 邮戳盖在邮票左下角、压住票面，跟素材一样是"盖上去"而不是"印在旁边"。
        Canvas(Modifier.fillMaxSize()) {
            drawPostmark(
                center = Offset(size.width * 0.2f, size.height * 0.86f),
                radius = size.width * 0.36f,
                color = Color(0xFF3E4C58).copy(alpha = 0.2f),
            )
        }
    }
}

/** 底部竖条频谱。素材里它随音乐轻轻起伏，这里用相位差驱动，避免每帧读音频。 */
@Composable
private fun StampSpectrum(modifier: Modifier, unit: Float) {
    val phase by rememberInfiniteTransition(label = "stampSpectrum")
        .animateFloat(
            0f, (Math.PI * 2).toFloat(),
            animationSpec = infiniteRepeatable(tween(2600, easing = LinearEasing), RepeatMode.Restart),
            label = "stampSpectrumPhase",
        )
    Canvas(modifier) {
        val bars = 58
        val gap = size.width / bars
        val barW = (gap * 0.30f).coerceAtLeast(1f)
        val maxH = size.height * 0.78f
        for (i in 0 until bars) {
            val t = i / bars.toFloat()
            val wave = 0.32f + 0.68f * abs(sin(phase + i * 0.42f)) * (0.55f + 0.45f * abs(sin(i * 0.17f + phase * 0.6f)))
            val h = maxH * wave.coerceIn(0.12f, 1f) * (0.5f + 0.5f * (1f - abs(t - 0.5f) * 1.4f).coerceIn(0f, 1f))
            drawRect(
                color = Color(0xFF243040).copy(alpha = 0.42f),
                topLeft = Offset(i * gap + (gap - barW) * 0.5f, size.height - h),
                size = Size(barW, h),
            )
        }
    }
}

/** 取当前曲目的歌词行：先催一次，再按递增间隔轮询，慢网也不放弃。 */
@Composable
private fun rememberStampLines(
    bridge: FoliaBridge,
    owner: ArtworkOwner?,
    onStatus: (Int) -> Unit,
): List<MonetTickerLine> {
    var lines by remember(owner) { mutableStateOf<List<MonetTickerLine>>(emptyList()) }
    LaunchedEffect(owner) {
        if (owner == null) {
            lines = emptyList()
            return@LaunchedEffect
        }
        val id = owner.id
        withContext(Dispatchers.IO) {
            // 在线 id 为空就别硬催：空 onlineId 会把当前曲目的歌词槽冲掉，反而永远取不到。
            if (owner.song.isNotBlank()) {
                runCatching { bridge.selectMonet(id, owner.provider, owner.song) }
            }
        }
        onStatus(0)
        val fast = longArrayOf(
            90L, 90L, 110L, 130L, 150L, 180L, 200L, 240L, 280L, 320L,
            380L, 450L, 520L, 620L, 750L, 900L, 1000L, 1200L, 1400L,
        )
        for (wait in fast) {
            val ready = withContext(Dispatchers.IO) {
                val current = runCatching { bridge.currentLyricsTrackId() }.getOrNull()
                if (current != id) null else runCatching { bridge.currentLyricsLines() }.getOrNull()
            }
            if (!ready.isNullOrEmpty()) {
                lines = ready
                onStatus(1)
                return@LaunchedEffect
            }
            delay(wait)
        }
        // 慢网：继续等 45 秒，每 1.2 秒看一眼，每 3 秒再催一次。
        var waited = fast.sum()
        var sinceKick = 0L
        while (waited < 45_000L) {
            delay(1200L)
            waited += 1200L
            sinceKick += 1200L
            if (sinceKick >= 3000L) {
                sinceKick = 0L
                withContext(Dispatchers.IO) {
                    // 慢网用重试接口，别重复 select 打断已经开始的取词。
                    if (owner.song.isNotBlank()) {
                        runCatching { bridge.retryMonetLyrics(id, owner.provider, owner.song) }
                    }
                }
            }
            val ready = withContext(Dispatchers.IO) {
                val current = runCatching { bridge.currentLyricsTrackId() }.getOrNull()
                if (current != id) null else runCatching { bridge.currentLyricsLines() }.getOrNull()
            }
            if (!ready.isNullOrEmpty()) {
                lines = ready
                onStatus(1)
                return@LaunchedEffect
            }
        }
        onStatus(2)
    }
    return lines
}

/** 当前正在唱的这行：加粗打底，笔尖按「第几个字 + 字内进度」平滑推进，唱到的字浮起淡入。 */
private fun DrawScope.drawSungLine(
    dim: TextLayoutResult,
    lit: TextLayoutResult,
    line: MonetTickerLine,
    positionMs: Long,
    top: Float,
    left: Float,
    widthPx: Int,
    amp: Float,
) {
    val text = line.text.ifBlank { "♪" }
    drawText(dim, topLeft = Offset(left, top))
    val progress = stampSungProgress(line, positionMs, text.length)
    if (progress <= 0f) return
    val committed = progress.toInt().coerceIn(0, text.length)
    val frac = (progress - committed).coerceIn(0f, 1f)
    val w = widthPx.toFloat()
    val paint: DrawScope.() -> Unit = { drawText(lit, topLeft = Offset(left, top)) }
    val tip = if (committed >= text.length) {
        Float.MAX_VALUE
    } else {
        val a = lit.getHorizontalPosition(committed, usePrimaryDirection = true)
        val b = lit.getHorizontalPosition((committed + 1).coerceAtMost(text.length), usePrimaryDirection = true)
        a + (b - a) * frac
    }
    for (i in 0 until lit.lineCount) {
        val ls = lit.getLineStart(i)
        val le = lit.getLineEnd(i)
        val topEdge = top + lit.getLineTop(i)
        val bottomEdge = top + lit.getLineBottom(i)
        when {
            committed >= le -> clipRect(left = left, top = topEdge, right = left + w, bottom = bottomEdge, block = paint)
            committed <= ls -> Unit
            else -> clipRect(left = left, top = topEdge, right = left + tip, bottom = bottomEdge, block = paint)
        }
    }
    if (committed < text.length && frac < 1f) {
        val li = lit.getLineForOffset(committed)
        val x0 = lit.getHorizontalPosition(committed, usePrimaryDirection = true)
        val x1 = lit.getHorizontalPosition((committed + 1).coerceAtMost(text.length), usePrimaryDirection = true)
        val lift = (1f - frac) * amp
        val fade = 0.88f + 0.12f * frac.coerceIn(0f, 1f)
        translate(top = -lift) {
            clipRect(
                left = left + x0,
                top = top + lit.getLineTop(li) - amp,
                right = left + x1,
                bottom = top + lit.getLineBottom(li) + 1f,
            ) {
                drawText(lit, topLeft = Offset(left, top), alpha = fade)
            }
        }
    }
}

/** 这一刻这一行唱到第几个字（带字内小数），有词级时间按词推，没有就按整行时长比例推。 */
private fun stampSungProgress(line: MonetTickerLine, positionMs: Long, length: Int): Float {
    if (length <= 0) return 0f
    if (positionMs <= line.startMs) return 0f
    if (positionMs >= line.endMs) return length.toFloat()
    val times = line.wordTimes
    val ends = line.wordEnds
    if (times.isEmpty() || ends.isEmpty()) {
        val span = (line.endMs - line.startMs).coerceAtLeast(1L)
        return length * ((positionMs - line.startMs).toFloat() / span).coerceIn(0f, 1f)
    }
    var prev = 0
    for (i in times.indices) {
        val start = times[i]
        val end = if (i + 1 < times.size) times[i + 1] else line.endMs.coerceAtLeast(start + 1L)
        val charEnd = (ends.getOrNull(i) ?: length).coerceIn(prev, length)
        if (positionMs < start) return prev.toFloat()
        if (positionMs < end) {
            val p = ((positionMs - start).toFloat() / (end - start).coerceAtLeast(1L)).coerceIn(0f, 1f)
            return (prev + (charEnd - prev) * p).coerceIn(0f, length.toFloat())
        }
        prev = charEnd
    }
    return length.toFloat()
}
