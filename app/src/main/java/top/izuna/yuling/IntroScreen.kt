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
import androidx.compose.foundation.layout.offset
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.res.colorResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.sin

/** How many specks ride the burst. Two circles each, so the cost stays flat on old phones. */
private const val DUST_COUNT = 150

/** Length of the rise: long enough to read as "飘到顶上", short enough not to feel like waiting. */
private const val SWEEP_NANOS = 1_520_000_000f

private fun ramp(a: Float, b: Float, x: Float): Float {
    val t = ((x - a) / (b - a)).coerceIn(0f, 1f)
    return t * t * (3f - 2f * t)
}

/**
 * Pre-generated dust. Every speck gets a lane across the bottom edge, a rise speed, a sway and its
 * own launch delay, so the burst reads as a curtain instead of one rigid wall. Nothing is allocated
 * while drawing.
 */
private class Dust(seed: Long, private val count: Int = DUST_COUNT) {
    val lane = FloatArray(count)
    val phase = FloatArray(count)
    val speed = FloatArray(count)
    val radius = FloatArray(count)
    val sway = FloatArray(count)
    val rate = FloatArray(count)
    val delay = FloatArray(count)

    init {
        val r = java.util.Random(seed)
        for (i in 0 until count) {
            lane[i] = r.nextFloat()
            phase[i] = r.nextFloat() * 6.2832f
            speed[i] = 0.82f + r.nextFloat() * 0.52f
            radius[i] = 1.0f + r.nextFloat() * 2.1f
            sway[i] = 5f + r.nextFloat() * 24f
            rate[i] = 0.5f + r.nextFloat() * 1.5f
            delay[i] = r.nextFloat() * 0.52f
        }
    }

    val size: Int get() = count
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
    val plate = colorResource(R.color.ic_launcher_background)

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
            onProgress(ramp(0.06f, 0.94f, t))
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
                    val fade = 1f - ramp(0.04f, 0.50f, p)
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
                Box(Modifier.size(118.dp)) {
                    // flat shadow plate: cheaper than an animated shadow and stable across frames
                    Box(
                        Modifier
                            .fillMaxSize()
                            .offset(y = 8.dp)
                            .clip(RoundedCornerShape(36.dp))
                            .background(colors.onSurface.copy(alpha = 0.10f)),
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .clip(RoundedCornerShape(34.dp))
                            .background(plate),
                        contentAlignment = Alignment.Center,
                    ) {
                        icon?.let {
                            Image(
                                bitmap = it,
                                contentDescription = null,
                                modifier = Modifier.fillMaxSize(0.62f),
                            )
                        }
                    }
                }
                Spacer(Modifier.height(26.dp))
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
            val mouth = h + 26f
            val span = h + 180f

            val glow = ramp(0f, 0.10f, p) * (1f - ramp(0.34f, 0.82f, p))
            if (glow > 0.01f) {
                drawRect(
                    brush = Brush.verticalGradient(
                        colors = listOf(Color.Transparent, colors.primary.copy(alpha = 0.16f * glow)),
                        startY = h * 0.55f,
                        endY = h,
                    ),
                    size = Size(w, h),
                )
            }

            val core = lerp(colors.primary, Color.White, 0.42f)
            for (i in 0 until dust.size) {
                val wait = dust.delay[i]
                if (p <= wait) continue
                val life = ((p - wait) / (1f - wait)).coerceIn(0f, 1f)
                val y = mouth - life * span * dust.speed[i]
                if (y < -60f) continue
                val a = ramp(0f, 0.08f, life) * (1f - ramp(0.55f, 1f, life))
                if (a <= 0.004f) continue
                val x = dust.lane[i] * w +
                    sin(life * 6.2832f * dust.rate[i] + dust.phase[i]) * dust.sway[i] * (0.3f + 0.7f * life)
                val r = dust.radius[i] * density * (1f - 0.3f * life)
                drawCircle(
                    color = colors.primary.copy(alpha = 0.20f * a),
                    radius = r * 2.8f,
                    center = Offset(x, y),
                )
                drawCircle(
                    color = core.copy(alpha = a * 0.85f),
                    radius = r,
                    center = Offset(x, y),
                )
            }
        }
    }
}
