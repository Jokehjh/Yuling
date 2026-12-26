package top.izuna.yuling

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutLinearInEasing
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.clickable
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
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
import androidx.compose.runtime.MutableLongState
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
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.scale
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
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
    /** 节奏频谱条颜色，空串用莫奈默认。 */
    val spectrumColor: String = "",
    /** 沉浸模式：只留正在唱的这句，字号放大、折行错落，下方一行小字预告下一句。 */
    val immersive: Boolean = false,
)

private val STAMP_INK = Color(0xFF26313B)
private val STAMP_TITLE = Color(0xFF20272E)
private val STAMP_ARTIST = Color(0xFF66737F)
private val STAMP_TITLE_DARK = Color(0xFFF5F3EF)
private val STAMP_ARTIST_DARK = Color(0xFFA6A39E)

@Composable
internal fun StampLyrics(
    bridge: FoliaBridge,
    playback: PlaybackSnapshot,
    options: StampOptions,
    dark: Boolean = false,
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
    // 没自定义过的时候跟着主题走：浅色模式是墨黑，深色模式（纯黑底）是浅色。
    val sungDefault = if (dark) Color(0xFFF5F3EF) else Color(0xFF1C1917)
    val unsungDefault = if (dark) Color(0xFFB6B2AC) else Color(0xFF8A8785)
    // 深色底是纯黑：自定义色若偏暗（比如深蓝、暗橄榄），在黑上唱过的行根本看不清，
    // 这里按色相往白里提亮到能读的亮度，颜色还是他自己选的，只是变浅。
    val sungColor = remember(options.sungColor, dark) {
        val picked = parseLyricColor(options.sungColor)?.let { Color(it) } ?: sungDefault
        if (dark) liftForDark(picked) else picked
    }
    val unsungColor = remember(options.unsungColor, dark) {
        parseLyricColor(options.unsungColor)?.let { Color(it) } ?: unsungDefault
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
        // 横屏左上角那枚封面头像和返回箭头是浮层，标题必须让开它们，不然歌名会被整个压住。
        val lyricTop = screenH * (if (landscape) 0.30f else 0.24f)
        val currentLineY = screenH * (if (landscape) 0.42f else 0.32f)
        val titleSp = if (landscape) (30f * unit).coerceIn(14f, 52f)
        else (21.5f * unit).coerceIn(13f, 30f)
        val density = LocalDensity.current
        val rowPx = with(density) { rowH.dp.toPx() }
        val midPx = with(density) { currentLineY.toPx() }
        val areaTopPx = with(density) { lyricTop.toPx() }
        val bottomPx = with(density) { (screenH * (if (landscape) 0.185f else 0.1f)).toPx() }
        val screenHPx = with(density) { screenH.toPx() }

        StampBackdrop(Modifier.fillMaxSize(), landscape = landscape, cover = cover, dark = dark)

        Column(
            Modifier
                .align(Alignment.TopStart)
                .padding(start = sidePad, top = screenH * (if (landscape) 0.168f else 0.125f)),
        ) {
            BasicText(
                playback.title.ifBlank { "未知曲目" },
                style = TextStyle(
                    color = if (dark) STAMP_TITLE_DARK else STAMP_TITLE,
                    fontSize = titleSp.sp,
                    lineHeight = (titleSp * 1.28f).sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Serif,
                ),
                maxLines = if (landscape) 1 else 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.width(screenW * (if (landscape) 0.56f else 0.6f)),
            )
            if (playback.artist.isNotBlank()) {
                Box(Modifier.padding(top = (if (landscape) 4f else 7f).dp * unit)) {
                    BasicText(
                        playback.artist,
                        style = TextStyle(
                            color = if (dark) STAMP_ARTIST_DARK else STAMP_ARTIST,
                            fontSize = if (landscape) (21f * unit).coerceIn(10f, 36f).sp
                            else (13.6f * unit).coerceIn(10f, 19f).sp,
                            fontFamily = FontFamily.Serif,
                        ),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.width(screenW * (if (landscape) 0.4f else 0.5f)),
                    )
                }
            }
        }

        // 邮票横竖屏都留着。
        StampMark(
            cover = cover,
            user = playback.artist.ifBlank { "YULING" }.take(14),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(
                    end = screenW * (if (landscape) 0.035f else 0.05f),
                    top = screenH * (if (landscape) 0.05f else 0.05f),
                )
                .size(if (landscape) screenH * 0.34f else screenW * 0.235f),
        )
        // 横屏右下角那枚圆形头像由播放器自己出（收起态就是它），这里不再重复画一个。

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
        // 每行原文下面挂一行译文：小一号、最多两行，跟原文同一个条目一起走景深。
        val trStyle = remember(lyricSp) {
            TextStyle(
                fontSize = (lyricSp * 0.56f).sp,
                lineHeight = (lyricSp * 0.80f).sp,
                fontFamily = FontFamily.Serif,
                fontWeight = FontWeight.Normal,
            )
        }
        val trLayouts = remember(lines, trStyle, widthPx) {
            lines.map { line ->
                val tr = line.translation?.trim().orEmpty()
                if (tr.isEmpty()) null else measurer.measure(
                    tr,
                    trStyle,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    constraints = Constraints(maxWidth = widthPx),
                )
            }
        }
        val innerGapPx = with(density) { (lyricSp * 0.12f).dp.toPx() }
        val lineGapPx = with(density) { (lyricSp * 1.02f).dp.toPx() }
        val itemHeights = remember(layouts, trLayouts, innerGapPx) {
            FloatArray(layouts.size) { i ->
                layouts[i].size.height +
                    (trLayouts.getOrNull(i)?.let { it.size.height + innerGapPx } ?: 0f)
            }
        }
        val tops = remember(layouts, itemHeights, lineGapPx) {
            FloatArray(layouts.size).also { arr ->
                var y = 0f
                for (i in layouts.indices) {
                    arr[i] = y
                    y += itemHeights[i] + lineGapPx
                }
            }
        }
        val curTop = tops.getOrElse(current) { 0f }
        val curHeight = itemHeights.getOrElse(current) { (lyricSp * 1.36f) }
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
                    color = (if (dark) STAMP_ARTIST_DARK else STAMP_ARTIST).copy(alpha = 0.7f),
                    fontSize = (12f * unit).coerceIn(10f, 18f).sp,
                    fontFamily = FontFamily.Serif,
                ),
                modifier = Modifier
                    .offset(x = sidePad, y = with(density) { midPx.toDp() })
                    .width(lyricWidth),
            )
        }
        val textLeft = with(density) { sidePad.toPx() }
        if (options.immersive) {
            ImmersiveStamp(
                line = lines.getOrNull(current),
                nextLine = lines.getOrNull(current + 1),
                key = current,
                clock = clock,
                sungColor = sungColor,
                unsungColor = unsungColor,
                baseSp = lyricSp,
                landscape = landscape,
                screenW = screenW,
                screenH = screenH,
            )
        } else {
            // 景深连续：贴着当前行越近越清晰，往上（唱过）和往下（没唱到）都是一级一级糊下去、淡下去。
            // 深色底是纯黑，浅色那套 alpha 压下去等于字直接消失，所以深色单独一套：
            // 模糊收一档、透明度整体抬高、最远的层也不许低到看不见。
            val depthLayers = if (dark) listOf(
                0.8f to 0.94f,
                1.8f to 0.86f,
                3.0f to 0.76f,
                4.2f to 0.66f,
            ) else listOf(
                1.0f to 0.88f,
                2.4f to 0.70f,
                4.0f to 0.50f,
                6.0f to 0.30f,
            )
            val depthFloor = if (dark) 0.52f else 0.16f
            val depthStep = if (dark) 0.03f else 0.05f
            val trDepthFactor = if (dark) 0.88f else 0.72f
            depthLayers.forEachIndexed { layerIndex, spec ->
                val blurDp = spec.first
                val baseAlpha = spec.second
                Canvas(
                    Modifier
                        .align(Alignment.TopStart)
                        .fillMaxWidth()
                        .height(screenH)
                        .blur(blurDp.dp),
                ) {
                    layouts.forEachIndexed { index, layout ->
                        if (index == current && index > sungUpTo) return@forEachIndexed
                        val sung = index <= sungUpTo
                        val rawD = if (sung) sungUpTo - index else index - current
                        val d = rawD.coerceAtLeast(1)
                        val tier = when {
                            d == 1 -> 0
                            d == 2 -> 1
                            d == 3 -> 2
                            else -> 3
                        }
                        if (tier != layerIndex) return@forEachIndexed
                        val top = tops[index] + shift
                        val h = layout.size.height.toFloat()
                        if (top < areaTopPx || top + h > screenHPx - bottomPx) return@forEachIndexed
                        val alpha = if (tier == 3) (baseAlpha - (d - 4) * depthStep).coerceAtLeast(depthFloor) else baseAlpha
                        drawText(
                            layout,
                            color = (if (sung) sungColor else unsungColor).copy(alpha = alpha),
                            topLeft = Offset(textLeft, top),
                        )
                        trLayouts.getOrNull(index)?.let { tr ->
                            drawText(
                                tr,
                                color = (if (sung) sungColor else unsungColor).copy(alpha = alpha * trDepthFactor),
                                topLeft = Offset(textLeft, top + h + innerGapPx),
                            )
                        }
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
                )
                trLayouts.getOrNull(index)?.let { tr ->
                    val raw = lines[index].text.ifBlank { "♪" }
                    val trText = lines[index].translation?.trim().orEmpty()
                    val ratio = if (raw.isEmpty()) 0f else
                        stampSungProgress(lines[index], clock.longValue, raw.length) / raw.length
                    // 译文跟着原文的演唱比例逐字推进，同样原地变实、不做位移。
                    drawSungProgress(
                        dim = tr,
                        dimColor = unsungColor.copy(alpha = 0.62f),
                        lit = tr,
                        litColor = sungColor.copy(alpha = 0.90f),
                        textLength = trText.length,
                        progress = ratio.coerceIn(0f, 1f) * trText.length,
                        top = top + h + innerGapPx,
                        left = textLeft,
                        widthPx = widthPx,
                    )
                }
            }
        }

        // 深色底下频谱条同样是纯黑，自定义色太暗会看不见，跟歌词一样按色相提到浅色。
        val spectrumColor = remember(options.spectrumColor, dark) {
            val picked = parseLyricColor(options.spectrumColor)?.let { Color(it) }
                ?: if (dark) Color(0xFFEDEAE5) else Color(0xFF44403C)
            if (dark) liftForDark(picked) else picked
        }
        StampSpectrum(
            Modifier
                .align(Alignment.BottomStart)
                .fillMaxWidth()
                .size(screenW, screenH * (if (landscape) 0.072f else 0.052f)),
            bridge = bridge,
            barColor = spectrumColor,
        )
    }
}

/**
 * 沉浸模式：屏幕中部固定两行。
 * 上行是正在唱的这句，靠左，字号大，唱到的字清晰、没唱到的字轻微虚化；
 * 下行是下一句，靠右并与上行错开一个行距，压暗压虚，不参与逐字。
 * 这句唱完：上行淡出往左上飘走，下行从自己那一行的位置升上来放大接棒并开始逐字，
 * 再下一句同时从右侧飘到下行位置，整个过程交叉进行，不留空档。颜色沿用邮票自己的已唱/未唱色。
 */
@Composable
private fun BoxScope.ImmersiveStamp(
    line: MonetTickerLine?,
    nextLine: MonetTickerLine?,
    key: Int,
    clock: MutableLongState,
    sungColor: Color,
    unsungColor: Color,
    baseSp: Float,
    landscape: Boolean,
    screenW: Dp,
    screenH: Dp,
) {
    val density = LocalDensity.current
    val screenWPx = with(density) { screenW.toPx() }
    val screenHPx = with(density) { screenH.toPx() }
    val sidePadPx = screenWPx * (if (landscape) 0.07f else 0.08f)
    val widthPx = (screenWPx - sidePadPx * 2f).roundToInt().coerceAtLeast(1)
    val sp = (baseSp * (if (landscape) 1.58f else 1.18f)).coerceIn(12f, if (landscape) 64f else 42f)
    val style = remember(sp) {
        TextStyle(
            fontSize = sp.sp,
            lineHeight = (sp * 1.76f).sp,
            fontFamily = FontFamily.Serif,
            fontWeight = FontWeight.Normal,
        )
    }
    val nextSpFactor = if (landscape) 0.56f else 0.42f
    val nextStyle = remember(sp, landscape) {
        TextStyle(
            fontSize = (sp * nextSpFactor).sp,
            lineHeight = (sp * nextSpFactor * 1.24f).sp,
            fontFamily = FontFamily.Serif,
            fontWeight = FontWeight.Normal,
        )
    }
    val measurer = rememberTextMeasurer()

    val curText = remember(line?.text, style, widthPx) {
        line?.text?.let { balancedStampText(it.ifBlank { "♪" }, style, widthPx, measurer) }
    }
    val curLayout = remember(curText, style, widthPx) {
        curText?.let { measurer.measure(it, style, constraints = Constraints(maxWidth = widthPx)) }
    }
    val nextLayout = remember(nextLine?.text, nextStyle, widthPx) {
        nextLine?.let {
            measurer.measure(
                it.text.ifBlank { "♪" },
                nextStyle,
                maxLines = 2,
                constraints = Constraints(maxWidth = widthPx),
            )
        }
    }
    // 交叉过渡：enter 管新上行（0→1），leave 管旧上行（1→0），两条同时跑。
    val enter = remember { Animatable(1f) }
    val leave = remember { Animatable(0f) }
    var prevText by remember { mutableStateOf<String?>(null) }
    var prevLine by remember { mutableStateOf<MonetTickerLine?>(null) }
    var prevKey by remember { mutableIntStateOf(-1) }
    LaunchedEffect(key, curText) {
        val changed = prevKey != -1 && prevText != null && curText != null && prevText != curText
        if (changed) {
            leave.snapTo(1f)
            enter.snapTo(0f)
            coroutineScope {
                launch { leave.animateTo(0f, tween(durationMillis = 240, easing = FastOutLinearInEasing)) }
                launch { enter.animateTo(1f, tween(durationMillis = 380, easing = FastOutSlowInEasing)) }
            }
        } else {
            leave.snapTo(0f)
            enter.snapTo(0f)
            enter.animateTo(1f, tween(durationMillis = 300, easing = FastOutSlowInEasing))
        }
        prevText = curText
        prevLine = line
        prevKey = key
    }
    // 新的下一句落到下行：从右侧淡入飘入。
    val nextEnter = remember { Animatable(1f) }
    LaunchedEffect(nextLine?.text) {
        nextEnter.snapTo(0f)
        nextEnter.animateTo(1f, tween(durationMillis = 340, easing = FastOutSlowInEasing))
    }

    val centerY = screenHPx * (if (landscape) 0.500f else 0.355f)
    val prevLayout = remember(prevText, style, widthPx) {
        prevText?.let { measurer.measure(it, style, constraints = Constraints(maxWidth = widthPx)) }
    }
    val curH = (curLayout?.size?.height ?: 0).toFloat()
    val oldH = (prevLayout?.size?.height ?: 0).toFloat()
    val blockH = maxOf(curH, oldH)
    val curTop = centerY - blockH * 0.5f
    val gapPx = with(density) { (sp * 0.55f).dp.toPx() }
    val nextH = (nextLayout?.size?.height ?: 0).toFloat()
    val nextTop = screenHPx * (if (landscape) 0.700f else 0.775f) - nextH * 0.5f

    // 上行入场从下行那一带升上来：偏右、偏下一个行距、小一号。
    val riseDx = widthPx * 0.30f
    val riseDy = curH * 0.62f + gapPx
    val riseScale = 0.54f
    val leaveShift = screenWPx * (if (landscape) 0.05f else 0.06f)
    val leaveRise = with(density) { 9.dp.toPx() }

    val areaTop = (centerY - screenHPx * 0.30f).coerceAtLeast(0f)
    val areaHeight = (screenHPx * 0.60f).coerceAtLeast(1f)
    val blurDp = if (landscape) 1.6f else 2.2f

    if (prevText != null && prevText != curText && prevLayout != null) {
        run {
            ImmersiveSlot(
                layout = prevLayout,
                line = prevLine,
                clock = clock,
                progress = { leave.value },
                entering = false,
                startDx = riseDx,
                startDy = riseDy,
                startScale = riseScale,
                sungColor = sungColor,
                unsungColor = unsungColor,
                sidePadPx = sidePadPx,
                widthPx = widthPx,
                top = curTop,
                areaTop = areaTop,
                areaHeight = areaHeight,
                leaveShift = leaveShift,
                leaveRise = leaveRise,
                blurDp = blurDp,
                centered = landscape,
            )
        }
    }
    if (curLayout != null) {
        ImmersiveSlot(
            layout = curLayout,
            line = line,
            clock = clock,
            progress = { enter.value },
            entering = true,
            startDx = riseDx,
            startDy = riseDy,
            startScale = riseScale,
            sungColor = sungColor,
            unsungColor = unsungColor,
            sidePadPx = sidePadPx,
            widthPx = widthPx,
            top = curTop,
            areaTop = areaTop,
            areaHeight = areaHeight,
            leaveShift = leaveShift,
            leaveRise = leaveRise,
            blurDp = blurDp,
            centered = landscape,
        )
    }
    // 下行：下一句，靠右压暗压虚，等它升上来。
    if (nextLayout != null) {
        val a = (if (landscape) 0.55f else 0.58f) * nextEnter.value
        val dx = (1f - nextEnter.value) * screenWPx * (if (landscape) 0.06f else 0.05f)
        if (a > 0.01f) {
            Canvas(
                Modifier
                    .align(Alignment.TopStart)
                    .fillMaxWidth()
                    .height(screenH),
            ) {
                val nextShift = if (landscape) screenWPx * 0.09f else 0f
                drawText(
                    nextLayout,
                    topLeft = Offset(
                        x = (screenWPx - nextLayout.size.width) * 0.5f + nextShift + dx,
                        y = nextTop,
                    ),
                    color = unsungColor.copy(alpha = a),
                )
            }
        }
    }
}

/** 旧句只在它与新句不同、且离场动画还在跑时才画。 */
private fun prevLayoutReady(prev: String?, cur: String?): Boolean = prev != null && prev != cur

/**
 * 一个槽位：模糊的未唱层 + 清晰的已唱层，同一套位移与缩放变换。
 * entering 时从 startDx/startDy/startScale 升到位；离场时往左上飘走、微微放大。
 */
@Composable
private fun BoxScope.ImmersiveSlot(
    layout: TextLayoutResult,
    line: MonetTickerLine?,
    clock: MutableLongState,
    progress: () -> Float,
    entering: Boolean,
    startDx: Float,
    startDy: Float,
    startScale: Float,
    sungColor: Color,
    unsungColor: Color,
    sidePadPx: Float,
    widthPx: Int,
    top: Float,
    areaTop: Float,
    areaHeight: Float,
    leaveShift: Float,
    leaveRise: Float,
    blurDp: Float,
    centered: Boolean,
) {
    val density = LocalDensity.current
    val areaTopDp = with(density) { areaTop.toDp() }
    val areaHeightDp = with(density) { areaHeight.toDp() }
    val baseLeft = if (centered) sidePadPx + (widthPx - layout.size.width) * 0.5f else sidePadPx
    val stagger = !centered
    val pivot = Offset(
        x = if (centered) baseLeft + layout.size.width * 0.5f else sidePadPx + widthPx * 0.5f,
        y = top + layout.size.height * 0.5f - areaTop,
    )

    val body: DrawScope.(Boolean) -> Unit = { blurredFlag ->
        val p = progress().coerceIn(0f, 1f)
        if (p > 0.001f) {
            val off = 1f - p
            val alpha = p
            val dx = if (entering) off * startDx else -off * leaveShift
            val dy = if (entering) off * startDy else -off * leaveRise
            val sc = if (entering) startScale + (1f - startScale) * p else 1f + 0.02f * off
            val textTop = top + dy - areaTop
            val left = baseLeft + dx
            scale(scaleX = sc, scaleY = sc, pivot = pivot) {
                if (blurredFlag) {
                    drawStaggered(
                        layout = layout,
                        top = textTop,
                        left = left,
                        widthPx = widthPx,
                        color = unsungColor.copy(alpha = 0.92f * alpha),
                        stagger = stagger,
                    )
                } else {
                    val pos = clock.longValue
                    val raw = line?.text.orEmpty()
                    val ph = if (line != null && raw.isNotEmpty()) stampSungProgress(line, pos, raw.length) else 0f
                    drawStaggeredSung(
                        layout = layout,
                        progress = ph,
                        top = textTop,
                        left = left,
                        widthPx = widthPx,
                        color = sungColor.copy(alpha = alpha),
                        stagger = stagger,
                    )
                }
            }
        }
    }

    Canvas(
        Modifier
            .align(Alignment.TopStart)
            .offset(y = areaTopDp)
            .fillMaxWidth()
            .height(areaHeightDp)
            .blur(blurDp.dp),
    ) {
        body(true)
    }
    Canvas(
        Modifier
            .align(Alignment.TopStart)
            .offset(y = areaTopDp)
            .fillMaxWidth()
            .height(areaHeightDp),
    ) {
        body(false)
    }
}

/** 整段逐行靠右对齐绘制，用于下行那句。 */
private fun DrawScope.drawRightAligned(
    layout: TextLayoutResult,
    top: Float,
    left: Float,
    widthPx: Int,
    color: Color,
) {
    for (i in 0 until layout.lineCount) {
        val dx = (widthPx - layout.getLineRight(i)).coerceAtLeast(0f)
        clipRect(
            left = left + dx + layout.getLineLeft(i),
            top = top + layout.getLineTop(i),
            right = left + dx + layout.getLineRight(i) + 2f,
            bottom = top + layout.getLineBottom(i),
        ) {
            drawText(layout, topLeft = Offset(left + dx, top), color = color)
        }
    }
}

/**
 * 长句折两行的断点：优先落在空格，其次取中点，避免按宽度硬折后末行只剩两三个字。
 */
private fun balancedStampText(
    text: String,
    style: TextStyle,
    maxWidth: Int,
    measurer: TextMeasurer,
): String {
    if (text.length < 10) return text
    val natural = measurer.measure(text, style, constraints = Constraints(maxWidth = maxWidth))
    if (natural.lineCount < 2) return text
    val mid = text.length / 2
    var cut = -1
    for (i in 1 until text.length) {
        if (text[i - 1] == ' ' || text[i] == ' ') {
            if (cut == -1 || abs(i - mid) < abs(cut - mid)) cut = i
        }
    }
    if (cut <= 0) cut = mid
    val head = text.substring(0, cut).trim()
    val tail = text.substring(cut).trim()
    if (head.isEmpty() || tail.isEmpty()) return text
    val joined = head + "\n" + tail
    val test = measurer.measure(joined, style, constraints = Constraints(maxWidth = maxWidth))
    return if (test.lineCount == 2) joined else text
}

/** 一句唱完到下一句之间留白：唱完 260ms 内淡出。 */
private fun goneOut(line: MonetTickerLine, positionMs: Long): Float {
    val over = positionMs - line.endMs
    if (over <= 0L) return 0f
    return (over / 260f).coerceIn(0f, 1f)
}

/**
 * 折行错落绘制：第一行靠左，第二行及以后靠右对齐到同一右边缘。
 * 每行单独裁一次，避免整块重复叠加把透明度越画越实。
 */
private fun DrawScope.drawStaggered(
    layout: TextLayoutResult,
    top: Float,
    left: Float,
    widthPx: Int,
    color: Color,
    stagger: Boolean = true,
) {
    for (i in 0 until layout.lineCount) {
        val dx = if (stagger) lineOffset(layout, i, widthPx) else 0f
        clipRect(
            left = left + dx + layout.getLineLeft(i),
            top = top + layout.getLineTop(i),
            right = left + dx + layout.getLineRight(i) + 2f,
            bottom = top + layout.getLineBottom(i),
        ) {
            drawText(layout, topLeft = Offset(left + dx, top), color = color)
        }
    }
}

/** 同上，但只画到第 progress 个字为止（可带小数，正在唱的那个字原地推进）。 */
private fun DrawScope.drawStaggeredSung(
    layout: TextLayoutResult,
    progress: Float,
    top: Float,
    left: Float,
    widthPx: Int,
    color: Color,
    stagger: Boolean = true,
) {
    if (progress <= 0f) return
    val committed = progress.toInt()
    val frac = (progress - committed).coerceIn(0f, 1f)
    for (i in 0 until layout.lineCount) {
        val ls = layout.getLineStart(i)
        val le = layout.getLineEnd(i)
        if (progress <= ls) continue
        val dx = if (stagger) lineOffset(layout, i, widthPx) else 0f
        val edge = if (progress >= le) {
            layout.getLineRight(i)
        } else {
            val idx = (committed - 1).coerceIn(ls, (le - 1).coerceAtLeast(ls))
            val box = layout.getBoundingBox(idx)
            box.right + box.width * frac
        }
        clipRect(
            left = left + dx + layout.getLineLeft(i),
            top = top + layout.getLineTop(i),
            right = left + dx + edge + 1f,
            bottom = top + layout.getLineBottom(i),
        ) {
            drawText(layout, topLeft = Offset(left + dx, top), color = color)
        }
    }
}

/** 第 i 行的横向错落量：第一行 0，其余右对齐到可用宽度。 */
private fun lineOffset(layout: TextLayoutResult, i: Int, widthPx: Int): Float {
    if (i == 0) return 0f
    return (widthPx - layout.getLineRight(i)).coerceAtLeast(0f)
}

/**
 * 邮票页的背景：只有底色，不再有水流。
 * 浅色模式取当前这首歌封面主色铺一层纯色底（不拿封面图当底，封面上的字不会透出来）；
 * 深色模式是纯黑，折痕与邮戳改用浅色，不在黑底上糊成一团。
 */
@Composable
private fun StampBackdrop(modifier: Modifier, landscape: Boolean, cover: ImageBitmap?, dark: Boolean) {
    val base = remember(cover) { cover?.let { coverTint(it) } } ?: Color(0xFFE9EFF4)
    BoxWithConstraints(modifier) {
        Canvas(Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            if (dark) {
                drawRect(color = Color(0xFF000000))
            } else {
                drawRect(color = base)
                // 一点点体积，别是一块死平的颜色：上面亮一点，下面沉一点。
                drawRect(
                    brush = Brush.verticalGradient(
                        colors = listOf(
                            Color.White.copy(alpha = 0.26f),
                            Color.White.copy(alpha = 0.05f),
                            Color(0xFF2F3B47).copy(alpha = 0.05f),
                        ),
                        startY = 0f,
                        endY = h,
                    ),
                )
            }

            // 折痕 + 半个更大的邮戳：黑底上必须有颜色，用浅色。
            val lineColor = if (dark) Color.White.copy(alpha = 0.20f) else Color(0xFF5B7186).copy(alpha = 0.16f)
            val markColor = if (dark) Color.White.copy(alpha = 0.16f) else Color(0xFF5B7186).copy(alpha = 0.12f)
            rotate(degrees = if (landscape) -14f else -18f, pivot = Offset(w, h * 0.03f)) {
                repeat(3) { i ->
                    val y = h * (0.012f + i * (if (landscape) 0.03f else 0.016f))
                    drawLine(
                        color = lineColor,
                        start = Offset(w * (if (landscape) 0.7f else 0.58f), y),
                        end = Offset(w * 1.02f, y + h * 0.006f),
                        strokeWidth = 1.6f.dp.toPx(),
                    )
                }
            }
            drawPostmark(
                center = Offset(w * 0.965f, h * (if (landscape) 0.02f else 0.048f)),
                radius = if (landscape) h * 0.2f else w * 0.155f,
                color = markColor,
            )
        }
    }
}

/** 深色模式下把偏暗的歌词色按色相往白里提，直到在黑底上够亮。 */
private fun liftForDark(color: Color): Color {
    val lum = (0.299f * color.red + 0.587f * color.green + 0.114f * color.blue).coerceIn(0f, 0.999f)
    if (lum >= 0.78f) return color
    val t = ((0.82f - lum) / (1f - lum)).coerceIn(0f, 1f)
    return Color(
        red = color.red + (1f - color.red) * t,
        green = color.green + (1f - color.green) * t,
        blue = color.blue + (1f - color.blue) * t,
        alpha = color.alpha,
    )
}

/** 从封面取主色：缩到 8×8 求平均，丢掉纯黑纯白，再转 HSV 压成很淡的一层纯色。 */
private fun coverTint(cover: ImageBitmap): Color {
    val side = 8
    val small = android.graphics.Bitmap.createScaledBitmap(cover.asAndroidBitmap(), side, side, true)
    var red = 0f
    var green = 0f
    var blue = 0f
    var weight = 0f
    for (y in 0 until side) {
        for (x in 0 until side) {
            val pixel = small.getPixel(x, y)
            val a = android.graphics.Color.alpha(pixel) / 255f
            if (a < 0.3f) continue
            val r = android.graphics.Color.red(pixel) / 255f
            val g = android.graphics.Color.green(pixel) / 255f
            val b = android.graphics.Color.blue(pixel) / 255f
            val lum = 0.299f * r + 0.587f * g + 0.114f * b
            if (lum < 0.06f || lum > 0.96f) continue
            red += r * a
            green += g * a
            blue += b * a
            weight += a
        }
    }
    if (weight <= 0f) return Color(0xFFE9EFF4)
    red /= weight
    green /= weight
    blue /= weight
    val hsv = FloatArray(3)
    android.graphics.Color.RGBToHSV((red * 255).toInt(), (green * 255).toInt(), (blue * 255).toInt(), hsv)
    val argb = android.graphics.Color.HSVToColor(floatArrayOf(hsv[0], 0.28f, 0.965f))
    return Color(argb)
}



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

/** 横屏的圆形音乐头像：就是一枚干净裁圆的封面，点它展开播放卡。 */
@Composable
private fun CircleCoverMark(cover: ImageBitmap?, playing: Boolean, modifier: Modifier) {
    Box(
        modifier
            .shadow(8.dp, CircleShape)
            .clip(CircleShape)
            .background(Color(0xFFE3EDF3)),
    ) {
        if (cover != null) {
            Image(
                bitmap = cover,
                contentDescription = null,
                contentScale = androidx.compose.ui.layout.ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )
        }
        // 只留一道极细的边，把圆和纸面分开，不抢封面。
        Canvas(Modifier.fillMaxSize()) {
            drawCircle(
                color = Color(0xFF5B7186).copy(alpha = 0.16f),
                radius = size.minDimension * 0.5f - 0.75.dp.toPx(),
                style = Stroke(width = 1.5.dp.toPx()),
            )
        }
    }
}

/** 节奏频谱条：按真实音频能量逐帧起伏，低频一冲就整排弹一下，卡在鼓点上。 */
@Composable
private fun StampSpectrum(modifier: Modifier, bridge: FoliaBridge, barColor: Color) {
    val bars = 96
    val heights = remember { FloatArray(bars) }
    val tick = remember { mutableIntStateOf(0) }
    val bassSmooth = remember { floatArrayOf(0f) }
    val kick = remember { floatArrayOf(0f) }
    // 向上漂浮的粒子：每条都从某根柱子的顶端起步，往上飘、边飘边淡，飘出去再回到柱顶重生。
    val specks = 56
    val speckX = remember { FloatArray(specks) }
    val speckY = remember { FloatArray(specks) }
    val speckV = remember { FloatArray(specks) }
    val speckR = remember { FloatArray(specks) }
    val rnd = remember { java.util.Random(20261226L) }
    remember(specks) {
        for (k in 0 until specks) {
            speckX[k] = rnd.nextFloat()
            speckY[k] = rnd.nextFloat()
            speckV[k] = 0.012f + rnd.nextFloat() * 0.022f
            speckR[k] = 0.55f + rnd.nextFloat() * 1.05f
        }
        true
    }
    LaunchedEffect(bridge) {
        var frame = 0L
        while (true) {
            withFrameNanos { _ ->
                frame++
                // 30fps 采样就够跟鼓点，省电也不抖。
                if (frame % 2L != 0L) return@withFrameNanos
                val levels = bridge.audioLevels()
                val playing = levels.hasSpectrum
                val bands = floatArrayOf(
                    (levels.bass / 255.0).toFloat(),
                    (levels.lowMid / 255.0).toFloat(),
                    (levels.mid / 255.0).toFloat(),
                    (levels.vocal / 255.0).toFloat(),
                    (levels.treble / 255.0).toFloat(),
                )
                // 低频冲上来就是一下鼓点，整排条跟着弹一下。
                val bass = bands[0]
                val rising = bass > bassSmooth[0] + 0.05f && bass > 0.16f
                bassSmooth[0] = bassSmooth[0] * 0.70f + bass * 0.30f
                if (rising) kick[0] = 1f
                kick[0] *= 0.78f
                val weights = intArrayOf(0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4)
                for (i in 0 until bars) {
                    val bandIndex = weights[(i * weights.size) / bars]
                    val energy = if (playing) bands[bandIndex] else 0f
                    val shape = 0.55f + 0.45f * abs(sin(i * 0.37f))
                    val target = (energy * shape * 1.35f + kick[0] * 0.22f * shape).coerceIn(0f, 1f)
                    // 冲上去快，落下来慢一点，看着才有弹性。
                    heights[i] = if (target > heights[i]) target else heights[i] * 0.82f + target * 0.18f
                }
                for (k in 0 until specks) {
                    speckY[k] += speckV[k]
                    if (speckY[k] > 1f) {
                        speckY[k] = 0f
                        speckX[k] = rnd.nextFloat()
                        speckV[k] = 0.012f + rnd.nextFloat() * 0.022f
                        speckR[k] = 0.55f + rnd.nextFloat() * 1.05f
                    }
                }
                tick.intValue++
            }
        }
    }
    val frameTick = tick.intValue
    Canvas(modifier) {
        if (frameTick < 0) return@Canvas
        val gap = size.width / bars
        val barW = (gap * 0.30f).coerceIn(1.0f, 3.4f)
        val maxH = size.height * 0.80f
        val density = this
        for (i in 0 until bars) {
            val level = heights[i].coerceIn(0.04f, 1f)
            val h = (maxH * level).coerceAtLeast(1.2f)
            val left = i * gap + (gap - barW) * 0.5f
            val top = size.height - h
            drawRect(barColor.copy(alpha = 0.78f), Offset(left, top), Size(barW, h))
            // 柱顶一点微光，像被鼓点烫了一下，不抢条本身。
            drawCircle(
                color = barColor.copy(alpha = 0.55f),
                radius = (barW * 0.62f).coerceAtLeast(0.8f),
                center = Offset(left + barW * 0.5f, top),
            )
        }
        // 向上漂浮的粒子：从柱顶起步，越往上越小越淡。
        for (k in 0 until specks) {
            val t = speckY[k]
            val idx = (speckX[k] * bars).toInt().coerceIn(0, bars - 1)
            val level = heights[idx].coerceIn(0.04f, 1f)
            val baseY = size.height - maxH * level
            val travel = (baseY).coerceAtLeast(size.height * 0.55f)
            val cy = baseY - t * travel
            val alpha = (1f - t) * (1f - t) * 0.62f * (0.35f + 0.65f * level)
            if (alpha > 0.02f) {
                drawCircle(
                    color = barColor.copy(alpha = alpha),
                    radius = (speckR[k] * (1f - 0.35f * t) * density.density),
                    center = Offset(speckX[k] * size.width, cy),
                )
            }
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
) {
    val text = line.text.ifBlank { "♪" }
    drawSungProgress(
        dim = dim,
        dimColor = Color.Unspecified,
        lit = lit,
        litColor = Color.Unspecified,
        textLength = text.length,
        progress = stampSungProgress(line, positionMs, text.length),
        top = top,
        left = left,
        widthPx = widthPx,
    )
}

/**
 * 按「唱到第几个字（可带小数）」把已唱部分裁出来画在原文上：
 * 先整行铺淡色，再逐行 clipRect 盖一层实色，正在唱的那个字原地由淡到实。
 * 译文也复用同一套 —— 它没有自己的时间轴，按原文唱到的比例映射到译文字数上。
 */
private fun DrawScope.drawSungProgress(
    dim: TextLayoutResult,
    dimColor: Color,
    lit: TextLayoutResult,
    litColor: Color,
    textLength: Int,
    progress: Float,
    top: Float,
    left: Float,
    widthPx: Int,
) {
    drawText(dim, topLeft = Offset(left, top), color = dimColor)
    if (progress <= 0f || textLength <= 0) return
    val committed = progress.toInt().coerceIn(0, textLength)
    val frac = (progress - committed).coerceIn(0f, 1f)
    val w = widthPx.toFloat()
    val paint: DrawScope.() -> Unit = { drawText(lit, topLeft = Offset(left, top), color = litColor) }
    val tip = if (committed >= textLength) {
        Float.MAX_VALUE
    } else {
        val a = lit.getHorizontalPosition(committed, usePrimaryDirection = true)
        val b = lit.getHorizontalPosition((committed + 1).coerceAtMost(textLength), usePrimaryDirection = true)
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
    if (committed < textLength && frac < 1f) {
        val li = lit.getLineForOffset(committed)
        val x0 = lit.getHorizontalPosition(committed, usePrimaryDirection = true)
        val x1 = lit.getHorizontalPosition((committed + 1).coerceAtMost(textLength), usePrimaryDirection = true)
        // 正在唱的那个字：原地由淡到实，不做上下位移，也不跳。
        val fade = 0.42f + 0.58f * frac.coerceIn(0f, 1f)
        clipRect(
            left = left + x0,
            top = top + lit.getLineTop(li),
            right = left + x1,
            bottom = top + lit.getLineBottom(li) + 1f,
        ) {
            drawText(lit, topLeft = Offset(left, top), alpha = fade, color = litColor)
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
