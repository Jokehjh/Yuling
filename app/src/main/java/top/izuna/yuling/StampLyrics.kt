package top.izuna.yuling

import androidx.compose.animation.core.Animatable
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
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
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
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
    val activeStart: String = "#F2A6DC",
    val activeEnd: String = "#B48BE6",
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
    val positionMs = (playback.positionSeconds * 1000).toLong()
    val current = remember(lines, positionMs) {
        lines.indexOfLast { it.startMs <= positionMs }.coerceAtLeast(0)
    }
    val activeStart = remember(options.activeStart) { parseLyricColor(options.activeStart)?.let { Color(it) } ?: Color(0xFFF2A6DC) }
    val activeEnd = remember(options.activeEnd) { parseLyricColor(options.activeEnd)?.let { Color(it) } ?: Color(0xFFB48BE6) }
    val gradient = remember(activeStart, activeEnd) { Brush.horizontalGradient(listOf(activeStart, activeEnd)) }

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
        val lyricTop = screenH * (if (landscape) 0.2f else 0.26f)
        val currentLineY = screenH * (if (landscape) 0.54f else 0.51f)
        val titleSp = ((if (landscape) 15f else 18.5f) * unit).coerceIn(12f, 26f)
        val density = LocalDensity.current
        val rowPx = with(density) { rowH.dp.toPx() }
        val midPx = with(density) { currentLineY.toPx() }
        val areaTopPx = with(density) { lyricTop.toPx() }
        val bottomPx = with(density) { (screenH * (if (landscape) 0.185f else 0.1f)).toPx() }
        val screenHPx = with(density) { screenH.toPx() }
        // 换行时整列平滑上移一行，位置完全由行号算出来，不依赖任何滚动容器。
        val shift by animateFloatAsState(
            targetValue = -current * rowPx,
            animationSpec = tween(durationMillis = 320, easing = LinearEasing),
            label = "stampLineShift",
        )
        // 行槽高不等于字高：基准要按「字」的高度对中，否则整列会比目标位置高半行字。
        val textHPx = with(density) { (lyricSp * 1.32f).dp.toPx() }
        val baseY = midPx - textHPx * 0.5f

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

        // 歌词：每一行按行号算绝对坐标直接放上去，当前行永远压在 midPx 上。
        if (lines.isEmpty()) {
            BasicText(
                "歌词加载中…",
                style = TextStyle(
                    color = STAMP_ARTIST.copy(alpha = 0.7f),
                    fontSize = (12f * unit).coerceIn(10f, 18f).sp,
                    fontFamily = FontFamily.Serif,
                ),
                modifier = Modifier
                    .offset(x = sidePad, y = with(density) { baseY.toDp() })
                    .width(lyricWidth),
            )
        } else {
            val firstIndex = (current - 6).coerceAtLeast(0)
            val lastIndex = (current + 6).coerceAtMost(lines.lastIndex)
            for (index in firstIndex..lastIndex) {
                val line = lines[index]
                val distance = index - current
                // 跟莫奈一样：唱过的行实，往下逐行淡下去。
                val alpha = when {
                    distance < 0 -> 0.9f
                    distance == 0 -> 1f
                    distance == 1 -> 0.82f
                    distance == 2 -> 0.62f
                    distance == 3 -> 0.4f
                    distance == 4 -> 0.24f
                    else -> 0.14f
                }
                val yPx = baseY + index * rowPx + shift
                // 只画歌词区里的行，超出范围的直接跳过，省一层裁剪。
                if (yPx + textHPx < areaTopPx || yPx > screenHPx - bottomPx) continue
                if (distance == 0) {
                    // 正在唱的这行逐字推进：唱到的字粉紫渐变，没唱到的还是淡墨。
                    StampSungLine(
                        line = line,
                        positionMs = positionMs,
                        gradient = gradient,
                        lyricSp = lyricSp,
                        width = lyricWidth,
                        x = sidePad,
                        y = with(density) { yPx.toDp() },
                    )
                } else {
                    BasicText(
                        line.text.ifBlank { "♪" },
                        style = TextStyle(
                            color = STAMP_INK.copy(alpha = alpha),
                            fontSize = lyricSp.sp,
                            lineHeight = (lyricSp * 1.32f).sp,
                            fontFamily = FontFamily.Serif,
                            fontWeight = FontWeight.Normal,
                        ),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier
                            .offset(x = sidePad, y = with(density) { yPx.toDp() })
                            .width(lyricWidth),
                    )
                }
            }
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

/** 天空纸面：渐变走带 dither 的位图，避免逐阶色带被看成噪点；折痕和邮戳照旧用矢量画。 */
@Composable
private fun StampBackdrop(modifier: Modifier, landscape: Boolean) {
    Box(modifier) {
        BoxWithConstraints(Modifier.fillMaxSize()) {
            val hPx = with(LocalDensity.current) { maxHeight.toPx().roundToInt().coerceIn(2, 4096) }
            val sky = remember(hPx) { skyPaperBitmap(hPx) }
            val mist = remember { mistBitmap() }
            val shade = remember(hPx) { bottomShadeBitmap(hPx) }
            Canvas(Modifier.fillMaxSize()) {
                val dst = IntSize(size.width.roundToInt().coerceAtLeast(1), size.height.roundToInt().coerceAtLeast(1))
                drawImage(sky, dstSize = dst)
                drawImage(mist, dstSize = dst)
                drawImage(shade, dstSize = dst)
            }
        }
        Canvas(Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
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

private const val SKY_TOP = 0xFFE9F2F7.toInt()
private const val SKY_A = 0xFFD8E7EF.toInt()
private const val SKY_B = 0xFFBED4E2.toInt()
private const val SKY_C = 0xFF9FBACD.toInt()
private const val SKY_BOTTOM = 0xFF86A0B4.toInt()

/** 竖向天空渐变：宽 8px 的窄条，逐像素带抖动，拉伸后没有任何色带。 */
private fun skyPaperBitmap(h: Int): ImageBitmap {
    val w = 8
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

/** 斜向薄雾：小图带抖动，拉伸后是柔和的一道，不会出现阶梯。 */
private fun mistBitmap(): ImageBitmap {
    val n = 96
    val bmp = android.graphics.Bitmap.createBitmap(n, n, android.graphics.Bitmap.Config.ARGB_8888)
    val paint = android.graphics.Paint().apply {
        isDither = true
        shader = android.graphics.LinearGradient(
            0f, n.toFloat(), n.toFloat(), 0f,
            intArrayOf(0x00FFFFFF, 0x66FFFFFF, 0x00FFFFFF),
            floatArrayOf(0.1f, 0.5f, 0.95f),
            android.graphics.Shader.TileMode.CLAMP,
        )
    }
    android.graphics.Canvas(bmp).drawRect(0f, 0f, n.toFloat(), n.toFloat(), paint)
    return bmp.asImageBitmap()
}

/** 底部压一层灰蓝，让天空收得住。 */
private fun bottomShadeBitmap(h: Int): ImageBitmap {
    val w = 4
    val bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
    val paint = android.graphics.Paint().apply {
        isDither = true
        shader = android.graphics.LinearGradient(
            0f, 0f, 0f, h.toFloat(),
            intArrayOf(0x006D8AA2, 0x386D8AA2),
            floatArrayOf(0.86f, 1f),
            android.graphics.Shader.TileMode.CLAMP,
        )
    }
    android.graphics.Canvas(bmp).drawRect(0f, 0f, w.toFloat(), h.toFloat(), paint)
    return bmp.asImageBitmap()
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

/** 当前正在唱的一行：整行量一次布局，按已唱字数裁一条渐变上去，一个字一个字推。 */
@Composable
private fun StampSungLine(
    line: MonetTickerLine,
    positionMs: Long,
    gradient: Brush,
    lyricSp: Float,
    width: Dp,
    x: Dp,
    y: Dp,
) {
    val text = line.text.ifBlank { "♪" }
    val measurer = rememberTextMeasurer()
    val style = remember(lyricSp) {
        TextStyle(
            color = STAMP_INK.copy(alpha = 0.34f),
            fontSize = lyricSp.sp,
            lineHeight = (lyricSp * 1.32f).sp,
            fontFamily = FontFamily.Serif,
            fontWeight = FontWeight.Normal,
        )
    }
    val widthPx = with(LocalDensity.current) { width.roundToPx() }.coerceAtLeast(1)
    val layout = remember(text, style, widthPx) {
        measurer.measure(
            text = text,
            style = style,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            constraints = Constraints(maxWidth = widthPx),
        )
    }
    val sung = stampSungChars(line, positionMs, text.length)
    // 画布高度跟着真实排版高度走，避免字被画布底边裁掉。
    val heightDp = with(LocalDensity.current) { layout.size.height.toDp() }
    Canvas(
        Modifier
            .offset(x = x, y = y)
            .size(width, heightDp),
    ) {
        drawText(layout, topLeft = Offset.Zero)
        if (sung > 0) {
            val cut = layout.getHorizontalPosition(sung.coerceIn(0, text.length), usePrimaryDirection = true)
            clipRect(right = cut) {
                drawText(
                    textMeasurer = measurer,
                    text = text,
                    topLeft = Offset.Zero,
                    style = style.copy(brush = gradient),
                    maxLines = 1,
                    overflow = TextOverflow.Clip,
                    softWrap = false,
                )
            }
        }
    }
}

/** 这一刻这一行唱到第几个字：有词级时间按词推，没有就按整行时长比例推。 */
private fun stampSungChars(line: MonetTickerLine, positionMs: Long, length: Int): Int {
    if (length <= 0) return 0
    if (positionMs <= line.startMs) return 0
    if (positionMs >= line.endMs) return length
    val times = line.wordTimes
    val ends = line.wordEnds
    if (times.isEmpty() || ends.isEmpty()) {
        val span = (line.endMs - line.startMs).coerceAtLeast(1L)
        val p = ((positionMs - line.startMs).toFloat() / span).coerceIn(0f, 1f)
        return (length * p).toInt().coerceIn(0, length)
    }
    var prev = 0
    for (i in times.indices) {
        val start = times[i]
        val end = if (i + 1 < times.size) times[i + 1] else line.endMs.coerceAtLeast(start + 1L)
        val charEnd = (ends.getOrNull(i) ?: length).coerceIn(prev, length)
        if (positionMs < start) return prev
        if (positionMs < end) {
            val p = ((positionMs - start).toFloat() / (end - start).coerceAtLeast(1L)).coerceIn(0f, 1f)
            return (prev + (charEnd - prev) * p).toInt().coerceIn(0, length)
        }
        prev = charEnd
    }
    return length
}
