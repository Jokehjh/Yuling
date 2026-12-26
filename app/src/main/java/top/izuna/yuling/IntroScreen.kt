// Welcome screen: shown on first launch and again after every update.
// Just the icon, the name and one "开始体验" button. Tapping it makes dust grow out of the bottom
// edge, drift all the way to the top, and uncovers the home page that has been waiting underneath.
package top.izuna.yuling

import android.graphics.BitmapFactory
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt
import kotlin.math.sin

/** 近处雾团 / 中景光点 / 远处细尘，三段一起凑成有景深的一帘。 */
private const val NEAR_COUNT = 12
private const val MID_COUNT = 54
private const val FAR_COUNT = 92
private const val DUST_COUNT = NEAR_COUNT + MID_COUNT + FAR_COUNT

/** Length of the rise: long enough to read as "飘到顶上", short enough not to feel like waiting. */
private const val SWEEP_NANOS = 1_720_000_000f

private fun ramp(a: Float, b: Float, x: Float): Float {
    val t = ((x - a) / (b - a)).coerceIn(0f, 1f)
    return t * t * (3f - 2f * t)
}

/**
 * A soft light sprite drawn once: hard little core, wide feathered halo. Everything downstream
 * scales and tints this one bitmap, so a frame costs one texture blit per speck and no new paint.
 */
private fun glowSprite(side: Int = 128): ImageBitmap {
    val bmp = android.graphics.Bitmap.createBitmap(side, side, android.graphics.Bitmap.Config.ARGB_8888)
    val canvas = android.graphics.Canvas(bmp)
    val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
    val r = side / 2f
    paint.shader = android.graphics.RadialGradient(
        r, r, r,
        intArrayOf(
            android.graphics.Color.argb(255, 255, 255, 255),
            android.graphics.Color.argb(255, 255, 255, 255),
            android.graphics.Color.argb(180, 255, 255, 255),
            android.graphics.Color.argb(64, 255, 255, 255),
            android.graphics.Color.argb(0, 255, 255, 255),
        ),
        floatArrayOf(0f, 0.08f, 0.28f, 0.58f, 1f),
        android.graphics.Shader.TileMode.CLAMP,
    )
    canvas.drawCircle(r, r, r, paint)
    return bmp.asImageBitmap()
}

/**
 * Pre-generated dust, already ordered back-to-front: the big soft puffs sit behind, the crisp
 * specks ride on top. Drawing walks the arrays in order, so nothing is sorted per frame.
 */
private class Dust(seed: Long) {
    val lane = FloatArray(DUST_COUNT)
    val phase = FloatArray(DUST_COUNT)
    val speed = FloatArray(DUST_COUNT)
    val width = FloatArray(DUST_COUNT)
    val alpha = FloatArray(DUST_COUNT)
    val sway = FloatArray(DUST_COUNT)
    val rate = FloatArray(DUST_COUNT)
    val delay = FloatArray(DUST_COUNT)
    val tail = FloatArray(DUST_COUNT)
    val tone = IntArray(DUST_COUNT)

    init {
        val r = java.util.Random(seed)
        var i = 0
        // 近景：大而虚的雾团，慢，往中间聚
        repeat(NEAR_COUNT) {
            lane[i] = 0.5f + (r.nextFloat() - 0.5f) * 0.88f
            phase[i] = r.nextFloat() * 6.2832f
            speed[i] = 0.40f + r.nextFloat() * 0.20f
            width[i] = 24f + r.nextFloat() * 38f
            alpha[i] = 0.05f + r.nextFloat() * 0.07f
            sway[i] = 16f + r.nextFloat() * 40f
            rate[i] = 0.22f + r.nextFloat() * 0.46f
            delay[i] = r.nextFloat() * 0.46f
            tail[i] = 0.18f + r.nextFloat() * 0.30f
            tone[i] = 0
            i++
        }
        // 中景：看得清形状的光点
        repeat(MID_COUNT) {
            lane[i] = 0.5f + (r.nextFloat() - 0.5f) * 1.10f
            phase[i] = r.nextFloat() * 6.2832f
            speed[i] = 0.78f + r.nextFloat() * 0.30f
            width[i] = 3.4f + r.nextFloat() * 4.4f
            alpha[i] = 0.34f + r.nextFloat() * 0.32f
            sway[i] = 7f + r.nextFloat() * 22f
            rate[i] = 0.45f + r.nextFloat() * 0.75f
            delay[i] = r.nextFloat() * 0.50f
            tail[i] = 0.55f + r.nextFloat() * 0.75f
            tone[i] = if (r.nextFloat() < 0.20f) 1 else 0
            i++
        }
        // 远景：细、快、亮，负责把帘子织密
        repeat(FAR_COUNT) {
            lane[i] = r.nextFloat()
            phase[i] = r.nextFloat() * 6.2832f
            speed[i] = 1.00f + r.nextFloat() * 0.42f
            width[i] = 1.1f + r.nextFloat() * 1.6f
            alpha[i] = 0.22f + r.nextFloat() * 0.30f
            sway[i] = 3f + r.nextFloat() * 14f
            rate[i] = 0.7f + r.nextFloat() * 1.1f
            delay[i] = r.nextFloat() * 0.52f
            tail[i] = 0.9f + r.nextFloat() * 1.1f
            val roll = r.nextFloat()
            tone[i] = when {
                roll < 0.14f -> 1
                roll < 0.20f -> 2
                else -> 0
            }
            i++
        }
    }
}

@Composable
internal fun IntroScreen(
    onReveal: () -> Unit,
    onProgress: (Float) -> Unit,
    onDone: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val context = LocalContext.current
    val density = LocalDensity.current.density
    // 深色下用叠加发光，浅色下用普通叠色，否则白底上一加就糊成一片
    val dark = colors.background.luminance() < 0.4f

    // the launcher artwork arrives with its transparent ring; trim it so the mark sits centred
    // whatever padding the icon pack shipped with. Decoded off the main thread.
    val icon by produceState<ImageBitmap?>(null) {
        value = withContext(Dispatchers.Default) {
            runCatching {
                val src = BitmapFactory.decodeResource(context.resources, R.mipmap.ic_launcher_foreground)
                    ?: return@runCatching null
                val w = src.width
                val h = src.height
                var l = w
                var t = h
                var r = -1
                var b = -1
                val pixels = IntArray(w * h)
                src.getPixels(pixels, 0, w, 0, 0, w, h)
                for (y in 0 until h) for (x in 0 until w) {
                    if (pixels[y * w + x] ushr 24 > 20) {
                        if (x < l) l = x
                        if (x > r) r = x
                        if (y < t) t = y
                        if (y > b) b = y
                    }
                }
                if (r <= l || b <= t) src.asImageBitmap()
                else android.graphics.Bitmap.createBitmap(src, l, t, r - l + 1, b - t + 1).asImageBitmap()
            }.getOrNull()
        }
    }

    val sprite = remember { glowSprite() }
    val enter = remember { Animatable(0f) }
    val sweep = remember { Animatable(0f) }
    val dust = remember { Dust(20261226L) }
    var leaving by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        enter.animateTo(1f, tween(620, easing = FastOutSlowInEasing))
    }

    // Frame-driven so the curtain and the home page share one clock and cannot drift apart.
    LaunchedEffect(leaving) {
        if (!leaving) return@LaunchedEffect
        onReveal()
        val start = withFrameNanos { it }
        while (true) {
            val now = withFrameNanos { it }
            val t = ((now - start).toFloat() / SWEEP_NANOS).coerceIn(0f, 1f)
            sweep.snapTo(t)
            onProgress(ramp(0.08f, 0.96f, t))
            if (t >= 1f) break
        }
        onDone()
    }

    val press = remember { MutableInteractionSource() }
    val pressed by press.collectIsPressedAsState()
    val pressScale by animateFloatAsState(
        targetValue = if (pressed) 0.95f else 1f,
        animationSpec = spring(dampingRatio = 0.36f, stiffness = Spring.StiffnessMediumLow),
        label = "introPress",
    )

    val p = sweep.value
    val contentFade = 1f - ramp(0f, 0.32f, p)

    // The sheet itself is painted from the very first frame (no white flash before the fade-in);
    // only what sits on it fades up.
    Box(modifier = Modifier.fillMaxSize()) {
        // Backdrop: it dissolves as the dust climbs, so the home page shows through from below.
        // Also swallows taps on empty space while the hand-off is running.
        Box(
            modifier = Modifier
                .fillMaxSize()
                .drawBehind {
                    val fade = 1f - ramp(0.06f, 0.52f, p)
                    if (fade <= 0.002f) return@drawBehind
                    drawRect(colors.background, alpha = fade)
                    val cx = size.width / 2f
                    val cy = size.height * 0.42f
                    val rad = size.minDimension * 0.62f
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(
                                colors.primary.copy(alpha = 0.07f * fade * enter.value),
                                Color.Transparent,
                            ),
                            center = Offset(cx, cy),
                            radius = rad,
                        ),
                        radius = rad,
                        center = Offset(cx, cy),
                    )
                }
                .pointerInput(Unit) {
                    awaitPointerEventScope {
                        while (true) {
                            val event = awaitPointerEvent(PointerEventPass.Final)
                            event.changes.forEach { if (!it.isConsumed) it.consume() }
                        }
                    }
                },
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .padding(horizontal = 32.dp)
                .graphicsLayer {
                    alpha = enter.value * contentFade
                    translationY = -ramp(0f, 0.32f, p) * 46.dp.toPx()
                },
            verticalArrangement = Arrangement.SpaceBetween,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(
                modifier = Modifier.weight(1f).fillMaxWidth(),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                // 整枚图标直接铺开：没有底板、没有圆角框、没有阴影板。
                Box(Modifier.size(126.dp)) {
                    icon?.let {
                        Image(
                            bitmap = it,
                            contentDescription = null,
                            modifier = Modifier.fillMaxSize(),
                        )
                    }
                }
                Spacer(Modifier.height(22.dp))
                Text(
                    text = "屿灵",
                    color = colors.onSurface,
                    fontSize = 38.sp,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.graphicsLayer {
                        val e = enter.value
                        translationY = (1f - e) * (1f - e) * 14.dp.toPx()
                    },
                )
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 34.dp)
                    .graphicsLayer {
                        val a = ramp(0.15f, 0.45f, enter.value)
                        alpha = a
                        scaleX = pressScale * (0.95f + 0.05f * a)
                        scaleY = pressScale * (0.95f + 0.05f * a)
                    }
                    .background(colors.primary, RoundedCornerShape(50))
                    .clickable(
                        interactionSource = press,
                        indication = null,
                        enabled = !leaving,
                        role = Role.Button,
                    ) { leaving = true }
                    .padding(vertical = 17.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = "开始体验",
                    color = colors.onPrimary,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Medium,
                )
            }
        }

        Canvas(Modifier.fillMaxSize()) {
            if (p <= 0.001f) return@Canvas
            val w = size.width
            val h = size.height
            // mouth sits just under the bottom edge, so the first puff appears to grow out of it
            val mouth = h + 22f
            val span = h + 240f

            // 喷口：先是一闪，然后被上涌的粒子接管
            val surge = ramp(0f, 0.07f, p) * (1f - ramp(0.26f, 0.74f, p))
            if (surge > 0.01f) {
                drawRect(
                    brush = Brush.verticalGradient(
                        colors = listOf(
                            Color.Transparent,
                            colors.primary.copy(alpha = 0.10f * surge),
                            colors.primary.copy(alpha = 0.20f * surge),
                        ),
                        startY = h * 0.66f,
                        endY = h,
                    ),
                    size = Size(w, h),
                )
                val glowR = w * 0.62f
                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            colors.primary.copy(alpha = 0.16f * surge),
                            Color.Transparent,
                        ),
                        center = Offset(w / 2f, h),
                        radius = glowR,
                    ),
                    radius = glowR,
                    center = Offset(w / 2f, h),
                )
            }

            val base = colors.primary
            val bright = lerp(base, Color.White, 0.82f)
            val accent = colors.secondary
            val deep = if (dark) lerp(base, Color.White, 0.45f) else lerp(base, Color.Black, 0.18f)
            val cfDeep = ColorFilter.tint(deep, BlendMode.SrcIn)
            val cfBright = ColorFilter.tint(bright, BlendMode.SrcIn)
            val cfAccent = ColorFilter.tint(accent, BlendMode.SrcIn)
            val blend = if (dark) BlendMode.Plus else BlendMode.SrcOver

            for (i in 0 until DUST_COUNT) {
                val wait = dust.delay[i]
                if (p <= wait) continue
                val life = ((p - wait) / (1f - wait)).coerceIn(0f, 1f)
                val y = mouth - life * span * dust.speed[i]
                if (y < -120f) continue
                // 出生即亮，到顶缓灭；中段带一点呼吸，避免一板一眼
                var a = ramp(0f, 0.05f, life) * (1f - ramp(0.60f, 1f, life)) * dust.alpha[i]
                if (a <= 0.002f) continue
                a *= 0.88f + 0.12f * sin(life * 21f + dust.phase[i])
                val x = dust.lane[i] * w +
                    sin(life * 6.2832f * dust.rate[i] + dust.phase[i]) * dust.sway[i] * (0.35f + 0.65f * life)
                // 越升越快，拖尾跟着变长 —— 这是"飘"和"贴纸平移"的区别
                val dw = dust.width[i] * density
                val dh = dw * (1f + dust.tail[i] * (0.35f + 0.65f * life))
                drawImage(
                    image = sprite,
                    dstOffset = IntOffset((x - dw / 2f).roundToInt(), (y - dh / 2f).roundToInt()),
                    dstSize = IntSize(dw.roundToInt().coerceAtLeast(1), dh.roundToInt().coerceAtLeast(1)),
                    alpha = a.coerceIn(0f, 1f),
                    colorFilter = when (dust.tone[i]) {
                        1 -> cfBright
                        2 -> cfAccent
                        else -> cfDeep
                    },
                    blendMode = blend,
                )
            }
        }
    }
}
