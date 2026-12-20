package top.izuna.yuling.motion

/*
 * 以下三个控件按「夏夏的AI灵感 · 动效源码库」（MIT）的原版画布坐标重写：
 *  - JellySwitch        第 26 期 02 果冻弹跳开关（564 × 276 原坐标）
 *  - LiquidProgressBar  第 27 期 01 液态玻璃管进度条（840 × 128 原坐标）
 *  - StreamRing         第 30 期 02 流光圆环（环 r=241 / 盘 r=292 原坐标）
 * 绘制数值、渐变停靠点、缓动与弹簧参数均取自原 effect.js。
 */

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

private const val TAU = (Math.PI * 2).toFloat()
private const val HALF_PI = (Math.PI / 2).toFloat()

private fun clamp01(x: Float) = if (x < 0f) 0f else if (x > 1f) 1f else x

private fun lerp(a: Float, b: Float, t: Float) = a + (b - a) * t

private fun smoothstep(e0: Float, e1: Float, x: Float): Float {
    val d = if (abs(e1 - e0) < 1e-9f) 1e-9f else e1 - e0
    val u = clamp01((x - e0) / d)
    return u * u * (3f - 2f * u)
}

/** 原片同源解析弹簧：1 - e^(-ζωt)(cos(ωd·t) + ζω/ωd·sin(ωd·t)) */
private fun springEval(dt: Float, stiffness: Float = 310f, damping: Float = 15.5f): Float {
    if (dt <= 0f) return 0f
    val w0 = sqrt(stiffness)
    val zeta = damping / (2f * sqrt(stiffness))
    if (zeta >= 1f) {
        val env = exp(-w0 * dt)
        return 1f - env * (1f + w0 * dt)
    }
    val wd = w0 * sqrt(1f - zeta * zeta)
    val env = exp(-zeta * w0 * dt)
    return 1f - env * (cos(wd * dt) + (zeta * w0 / wd) * sin(wd * dt))
}

private fun hash1(n: Float): Float {
    val s = sin(n * 127.1f + 311.7f) * 43758.5453f
    return s - floor(s)
}

private fun mix(a: Float, b: Float, t: Float) = a + (b - a) * t

/** 带精确停靠点的线性渐变（原片 addColorStop 的等价写法） */
private fun lin(stops: List<Pair<Float, Color>>, start: Offset, end: Offset): Brush =
    Brush.linearGradient(*stops.toTypedArray(), start = start, end = end)

private fun mixColor(c1: Color, c2: Color, t: Float) = Color(
    red = mix(c1.red, c2.red, t),
    green = mix(c1.green, c2.green, t),
    blue = mix(c1.blue, c2.blue, t),
    alpha = mix(c1.alpha, c2.alpha, t),
)

/* ============================ 26 期 02 · 果冻弹跳开关 ============================ */

private const val JELLY_TW = 564f
private const val JELLY_TH = 276f
private const val JELLY_TR = 138f
private const val JELLY_BLOB_R = 98f
private const val JELLY_FLIGHT = 0.095f

/**
 * 果冻弹跳开关，落在 Material 开关的尺寸（52 × 26dp）。
 * 交互与无障碍语义不变：toggleable + Role.Switch + onCheckedChange。
 */
@Composable
fun JellySwitch(
    checked: Boolean,
    onCheckedChange: ((Boolean) -> Unit)?,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val pos = remember { mutableFloatStateOf(if (checked) 1f else 0f) }
    val vel = remember { mutableFloatStateOf(0f) }
    val hit = remember { mutableFloatStateOf(-1f) }
    val interaction = remember { MutableInteractionSource() }

    LaunchedEffect(checked) {
        val start = pos.floatValue
        val target = if (checked) 1f else 0f
        if (abs(start - target) < 0.001f) {
            pos.floatValue = target
            vel.floatValue = 0f
            hit.floatValue = -1f
            return@LaunchedEffect
        }
        val dir = if (target > start) 1f else -1f
        val begin = withFrameNanos { it }
        while (true) {
            val now = withFrameNanos { it }
            val dt = (now - begin) / 1_000_000_000f
            val e = springEval(dt)
            val eNext = springEval(dt + 0.014f)
            pos.floatValue = start + (target - start) * e
            vel.floatValue = (eNext - e) / 0.014f * dir
            hit.floatValue = if (dt >= JELLY_FLIGHT) dt - JELLY_FLIGHT else -1f
            if (dt > 0.9f) {
                pos.floatValue = target
                vel.floatValue = 0f
                hit.floatValue = -1f
                break
            }
        }
    }

    Canvas(
        modifier = modifier
            .size(52.dp, 26.dp)
            .toggleable(
                value = checked,
                enabled = enabled,
                role = Role.Switch,
                onValueChange = { onCheckedChange?.invoke(it) },
                interactionSource = interaction,
                indication = null,
            ),
    ) {
        val p = pos.floatValue
        val v = vel.floatValue
        val hitDt = hit.floatValue
        val k = size.width / JELLY_TW

        val speedStretch = min(0.36f, abs(v) * 0.068f)
        var sx = 1f + speedStretch
        var sy = 1f / (1f + speedStretch * 0.78f)
        var bubbleLag = -v.coerceIn(-26f, 26f) * 4.5f

        if (hitDt >= 0f) {
            val ramp = smoothstep(0f, 0.032f, hitDt)
            val jig = exp(-hitDt * 6.5f) * cos(hitDt * 30f) * ramp
            sx -= 0.28f * jig
            sy += 0.28f * jig
            bubbleLag += 20f * jig * (if (v >= 0f) 1f else -1f)
        }

        val colT = smoothstep(0.18f, 0.92f, clamp01(p))
        val base = Color(
            red = lerp(255f, 32f, colT) / 255f,
            green = lerp(88f, 214f, colT) / 255f,
            blue = lerp(132f, 156f, colT) / 255f,
        )
        val deep = Color(
            red = lerp(214f, 14f, colT) / 255f,
            green = lerp(42f, 158f, colT) / 255f,
            blue = lerp(88f, 114f, colT) / 255f,
        )
        val hi = Color(
            red = lerp(255f, 165f, colT) / 255f,
            green = lerp(195f, 255f, colT) / 255f,
            blue = lerp(212f, 232f, colT) / 255f,
        )

        translate(size.width / 2f, size.height / 2f) {
            scale(k, k, pivot = Offset.Zero) {
                drawJellyTray(base, hi)
                val bx = lerp(-JELLY_TW / 2f + 138f, JELLY_TW / 2f - 144f, p.coerceIn(-0.02f, 1.02f))
                translate(bx, 0f) { drawJellyBlob(base, deep, hi, sx, sy, bubbleLag) }
            }
        }
    }
}

private fun DrawScope.drawJellyTray(base: Color, hi: Color) {
    val halfW = JELLY_TW / 2f
    val halfH = JELLY_TH / 2f
    // 原片 46px 高斯投影，DrawScope 无模糊，用三层递减透明度近似。
    for (i in 0..2) {
        val grow = 6f * (i + 1)
        drawRoundRect(
            color = Color.Black.copy(alpha = 0.05f),
            topLeft = Offset(-halfW - grow, -halfH - grow + 22f),
            size = Size(JELLY_TW + grow * 2, JELLY_TH + grow * 2),
            cornerRadius = CornerRadius(JELLY_TR + grow),
        )
    }
    drawRoundRect(
        brush = Brush.linearGradient(
            colors = listOf(Color.White.copy(alpha = 0.92f), hi.copy(alpha = 0.45f)),
            start = Offset(0f, -halfH),
            end = Offset(0f, halfH),
        ),
        topLeft = Offset(-halfW, -halfH),
        size = Size(JELLY_TW, JELLY_TH),
        cornerRadius = CornerRadius(JELLY_TR),
    )
    drawRoundRect(
        brush = Brush.linearGradient(
            colors = listOf(base.copy(alpha = 0.16f), Color.White.copy(alpha = 0.55f)),
            start = Offset(0f, -halfH),
            end = Offset(0f, halfH),
        ),
        topLeft = Offset(-halfW + 12f, -halfH + 12f),
        size = Size(JELLY_TW - 24f, JELLY_TH - 24f),
        cornerRadius = CornerRadius(JELLY_TR - 12f),
    )
    drawRoundRect(
        color = Color.White.copy(alpha = 0.9f),
        topLeft = Offset(-halfW + 12f, -halfH + 12f),
        size = Size(JELLY_TW - 24f, JELLY_TH - 24f),
        cornerRadius = CornerRadius(JELLY_TR - 12f),
        style = Stroke(width = 3f),
    )
}

private fun DrawScope.drawJellyBlob(
    base: Color,
    deep: Color,
    hi: Color,
    sx: Float,
    sy: Float,
    bubbleLag: Float,
) {
    val r = JELLY_BLOB_R
    val n = 64

    // 投影（近似原 34px 阴影）
    for (g in 0..2) {
        val grow = 7f * (g + 1)
        val shadow = Path()
        for (j in 0..n) {
            val a = (j.toFloat() / n) * TAU
            val px = cos(a) * (r * sx + grow)
            val py = sin(a) * (r * sy + grow) + 16f
            if (j == 0) shadow.moveTo(px, py) else shadow.lineTo(px, py)
        }
        shadow.close()
        drawPath(shadow, base.copy(alpha = 0.05f))
    }

    val path = Path()
    for (i in 0..n) {
        val a = (i.toFloat() / n) * TAU
        val px = cos(a) * r * sx
        val py = sin(a) * r * sy
        if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
    }
    path.close()
    drawPath(
        path = path,
        brush = Brush.radialGradient(
            colors = listOf(
                hi.copy(alpha = 0.96f),
                base.copy(alpha = 0.92f),
                deep.copy(alpha = 0.94f),
                hi.copy(alpha = 0.82f),
            ),
            center = Offset(-28f * sx, -34f * sy),
            radius = r * 1.25f,
        ),
    )

    val bubbles = floatArrayOf(
        -34f, -18f, 10f,
        24f, 26f, 13f,
        -12f, 36f, 7f,
        38f, -14f, 8f,
        -42f, 18f, 6f,
        6f, -32f, 5f,
    )
    var i = 0
    while (i < bubbles.size) {
        val idx = (i / 3).toFloat()
        val ox = bubbles[i] * sx + bubbleLag * (0.7f + 0.1f * idx)
        val oy = bubbles[i + 1] * sy
        val br = bubbles[i + 2]
        drawCircle(Color.White.copy(alpha = 0.42f), br, Offset(ox, oy))
        drawCircle(Color.White.copy(alpha = 0.88f), br * 0.32f, Offset(ox - br * 0.3f, oy - br * 0.3f))
        i += 3
    }

    withTransform({ scale(sx, sy, pivot = Offset.Zero) }) {
        drawOval(
            brush = Brush.linearGradient(
                colors = listOf(Color.White.copy(alpha = 0.92f), Color.White.copy(alpha = 0.06f)),
                start = Offset(0f, -68f),
                end = Offset(0f, -24f),
            ),
            topLeft = Offset(-70f, -65f),
            size = Size(88f, 38f),
        )
        drawOval(
            color = Color.White.copy(alpha = 0.34f),
            topLeft = Offset(12f, 43f),
            size = Size(52f, 18f),
        )
    }
}

/* ============================ 27 期 01 · 液态玻璃管进度条 ============================ */

private const val TUBE_W = 840f
private const val TUBE_H = 128f

/**
 * 液态玻璃管进度条。progress 为 null 时液柱呼吸循环（对应原片未给出比例的等待态）。
 */
@Composable
fun LiquidProgressBar(
    progress: Float?,
    modifier: Modifier = Modifier,
) {
    val clock = remember { mutableFloatStateOf(0f) }
    LaunchedEffect(Unit) {
        val begin = withFrameNanos { it }
        while (true) {
            val now = withFrameNanos { it }
            clock.floatValue = (now - begin) / 1_000_000_000f
        }
    }
    Canvas(modifier) {
        val t = clock.floatValue
        val k = min(size.width / TUBE_W, size.height / TUBE_H)
        val tubeW = TUBE_W * k
        val tubeH = TUBE_H * k
        translate((size.width - tubeW) / 2f, (size.height - tubeH) / 2f) {
            scale(k, k, pivot = Offset.Zero) {
                drawLiquidTube(
                    p = if (progress == null) 0.34f + 0.24f * sin(t * 1.35f) else clamp01(progress),
                    t = t,
                    done = progress != null && progress >= 0.999f,
                )
            }
        }
    }
}

private fun DrawScope.drawLiquidTube(p: Float, t: Float, done: Boolean) {
    val bw = TUBE_W
    val bh = TUBE_H
    val r = bh / 2f
    val pad = 11f
    val iw = bw - pad * 2
    val ih = bh - pad * 2
    val ir = ih / 2f

    drawRoundRect(
        brush = lin(
            listOf(0f to Color(0xFFCFE1F2), 0.48f to Color(0xFFEEF6FD), 1f to Color(0xFFC7DBEE)),
            Offset(0f, -bh / 2f),
            Offset(0f, bh / 2f),
        ),
        topLeft = Offset(-bw / 2f, -bh / 2f),
        size = Size(bw, bh),
        cornerRadius = CornerRadius(r),
    )

    val fillW = (p * iw).coerceAtLeast(0f)
    val frontX = -iw / 2f + fillW
    val sloshAmp = (1f - pow6(p)) * 13f

    if (fillW > 2f) {
        val clip = Path().apply {
            addRoundRect(
                RoundRect(
                    rect = Rect(-iw / 2f, -ih / 2f, iw / 2f, ih / 2f),
                    cornerRadius = CornerRadius(ir),
                ),
            )
        }
        clipPath(clip) {
            // 后层海蓝浪波
            val back = Path()
            back.moveTo(-iw / 2f - 4f, ih / 2f + 4f)
            back.lineTo(-iw / 2f - 4f, -ih / 2f - 4f)
            var sy = -ih / 2f
            while (sy <= ih / 2f) {
                back.lineTo(frontX + 9f + sin(sy * 0.085f - t * 15f) * sloshAmp * 0.85f, sy)
                sy += 5f
            }
            back.lineTo(-iw / 2f - 4f, ih / 2f + 4f)
            back.close()
            drawPath(back, Color(0x850076E6.toInt()))

            // 前层青绿流光液柱
            val front = Path()
            front.moveTo(-iw / 2f - 4f, ih / 2f + 4f)
            front.lineTo(-iw / 2f - 4f, -ih / 2f - 4f)
            sy = -ih / 2f
            while (sy <= ih / 2f) {
                front.lineTo(frontX + sin(sy * 0.095f + t * 18f + 1.1f) * sloshAmp, sy)
                sy += 5f
            }
            front.lineTo(-iw / 2f - 4f, ih / 2f + 4f)
            front.close()
            drawPath(
                front,
                lin(
                    listOf(0f to Color(0xFF006CFF), 0.52f to Color(0xFF00C4EC), 1f to Color(0xFF12F4BE)),
                    Offset(-iw / 2f, 0f),
                    Offset(iw / 2f, 0f),
                ),
            )

            // 浪峰高光缘
            if (p < 0.992f) {
                val edge = Path()
                sy = -ih / 2f
                var first = true
                while (sy <= ih / 2f) {
                    val wx = frontX + sin(sy * 0.095f + t * 18f + 1.1f) * sloshAmp
                    if (first) {
                        edge.moveTo(wx, sy)
                        first = false
                    } else {
                        edge.lineTo(wx, sy)
                    }
                    sy += 5f
                }
                drawPath(edge, Color(0xD1EBFFFF.toInt()), style = Stroke(width = 4f))
            }

            // 左端进水射流
            if (p < 0.98f) {
                val jet = min(fillW, 130f)
                drawRect(
                    brush = Brush.linearGradient(
                        colors = listOf(Color(0xB8DCFFFF.toInt()), Color(0x00DCFFFF)),
                        start = Offset(-iw / 2f, 0f),
                        end = Offset(-iw / 2f + jet, 0f),
                    ),
                    topLeft = Offset(-iw / 2f, -9f),
                    size = Size(jet, 18f),
                )
            }

            // 24 颗上升气泡
            for (i in 0 until 24) {
                val fi = i.toFloat()
                val bxNorm = hash1(fi * 7f + 1f) * 0.94f
                if (bxNorm > p - 0.015f) continue
                val bx = -iw / 2f + bxNorm * iw + sin(t * 5.5f + i) * 5f
                val byCycle = (hash1(fi * 11f + 3f) + t * (0.48f + hash1(fi) * 0.38f)) % 1f
                val by = ih / 2f - byCycle * ih
                val br = 2.4f + hash1(fi * 5f) * 5.0f
                drawCircle(Color.White.copy(alpha = 0.42f), br, Offset(bx, by))
                drawCircle(Color.White.copy(alpha = 0.90f), br * 0.36f, Offset(bx - br * 0.3f, by - br * 0.3f))
            }
        }
    }

    // 管壁刻度
    for (i in 0..20) {
        val u = i / 20f
        val kx = lerp(-iw / 2f + 44f, iw / 2f - 44f, u)
        val major = i % 5 == 0
        val tickH = if (major) 20f else 10f
        drawLine(
            color = if (u <= p) Color.White.copy(alpha = 0.72f) else Color(0x472A4A6E),
            start = Offset(kx, ih / 2f - tickH - 4f),
            end = Offset(kx, ih / 2f - 4f),
            strokeWidth = if (major) 2.2f else 1.3f,
        )
    }

    // 顶部镜面反光带
    drawRoundRect(
        brush = lin(
            listOf(
                0f to Color.White.copy(alpha = 0.90f),
                0.55f to Color.White.copy(alpha = 0.25f),
                1f to Color.White.copy(alpha = 0f),
            ),
            Offset(0f, -ih / 2f),
            Offset(0f, -ih / 2f + 30f),
        ),
        topLeft = Offset(-iw / 2f + 12f, -ih / 2f + 4f),
        size = Size(iw - 24f, 26f),
        cornerRadius = CornerRadius(13f),
    )

    // 玻璃厚壁描边
    drawRoundRect(
        color = Color.White.copy(alpha = 0.94f),
        topLeft = Offset(-bw / 2f, -bh / 2f),
        size = Size(bw, bh),
        cornerRadius = CornerRadius(r),
        style = Stroke(width = 3.4f),
    )
    drawRoundRect(
        color = Color(0x575288BA),
        topLeft = Offset(-bw / 2f + 2.5f, -bh / 2f + 2.5f),
        size = Size(bw - 5f, bh - 5f),
        cornerRadius = CornerRadius(r - 2.5f),
        style = Stroke(width = 1.6f),
    )

    // 两端 O 型圈、铝端盖
    for (side in intArrayOf(-1, 1)) {
        val sealX = if (side < 0) -bw / 2f + 18f else bw / 2f - 26f
        drawRoundRect(
            color = Color(0xFF2A3442),
            topLeft = Offset(sealX, -bh / 2f + 10f),
            size = Size(8f, bh - 20f),
            cornerRadius = CornerRadius(4f),
        )
        val capX = if (side < 0) -bw / 2f - 16f else bw / 2f - 20f
        drawRoundRect(
            brush = lin(
                listOf(
                    0f to Color(0xFFCFD9E6), 0.28f to Color(0xFFFFFFFF),
                    0.68f to Color(0xFF95A6B6), 1f to Color(0xFFC4D2E0),
                ),
                Offset(0f, -bh / 2f + 6f),
                Offset(0f, bh / 2f - 6f),
            ),
            topLeft = Offset(capX, -bh / 2f + 6f),
            size = Size(36f, bh - 12f),
            cornerRadius = CornerRadius(10f),
        )
        drawRoundRect(
            color = Color(0x6B3A5068),
            topLeft = Offset(capX, -bh / 2f + 6f),
            size = Size(36f, bh - 12f),
            cornerRadius = CornerRadius(10f),
            style = Stroke(width = 1.5f),
        )
        var ky = -bh / 2f + 18f
        while (ky <= bh / 2f - 18f) {
            drawLine(
                color = Color(0x40465C76),
                start = Offset(capX + 8f, ky),
                end = Offset(capX + 28f, ky),
                strokeWidth = 1.4f,
            )
            ky += 10f
        }
    }
    // 左侧黄铜进水管嘴
    drawRoundRect(
        brush = lin(
            listOf(0f to Color(0xFFF5CE7A), 0.5f to Color(0xFFC48A2C), 1f to Color(0xFF855614)),
            Offset(0f, -18f),
            Offset(0f, 18f),
        ),
        topLeft = Offset(-bw / 2f - 34f, -18f),
        size = Size(20f, 36f),
        cornerRadius = CornerRadius(5f),
    )

    if (done) {
        // 满压瞬间的青绿顶帽（原 dtDone>0 分支）
        drawRoundRect(
            color = Color(0xFF0EE6BC),
            topLeft = Offset(bw / 2f - 55f, -bh / 2f - 30f),
            size = Size(26f, 11f),
            cornerRadius = CornerRadius(5.5f),
        )
    }
}

private fun pow6(x: Float): Float = x * x * x * x * x * x

/* ============================ 30 期 02 · 流光圆环 ============================ */

private const val RING_R = 241f
private const val DISC_R = 292f

/** 流光圆环：44dp 级加载指示，占位与尺寸对齐原 CircularProgressIndicator。 */
@Composable
fun StreamRing(modifier: Modifier = Modifier) {
    val clock = remember { mutableFloatStateOf(0f) }
    LaunchedEffect(Unit) {
        val begin = withFrameNanos { it }
        while (true) {
            val now = withFrameNanos { it }
            clock.floatValue = (now - begin) / 1_000_000_000f
        }
    }
    Canvas(modifier) {
        val t = clock.floatValue
        val k = size.minDimension / 2f / DISC_R
        scale(k, k, pivot = Offset.Zero) {
            // 底盘
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0xFF343044), Color(0xFF1A1926), Color(0xFF100F17)),
                    center = Offset(0f, -120f),
                    radius = DISC_R,
                ),
                radius = DISC_R,
            )
            // 暗槽 + 底轨
            drawCircle(Color(0xFF0C0D19), RING_R, style = Stroke(width = 49f))
            drawCircle(Color(0xFF272C3A), RING_R, style = Stroke(width = 39f))

            // 进度弧：原片一圈 1.875s，三段 0.18 / 0.49 / 0.33 推进后归零再来
            val cycle = 1.875f
            val phase = (t % cycle) / cycle
            val s = phase * 4f
            val u = 0.018f + 0.982f * (
                0.18f * onCurve(s, 1f, 0.9f) +
                    0.49f * onCurve(s, 2f, 0.84f) +
                    0.33f * onCurve(s, 3f, 0.79f)
                )
            val sweep = 360f * clamp01(u)
            rotate(-90f, pivot = Offset.Zero) {
                drawArc(
                    brush = Brush.sweepGradient(
                        colors = listOf(
                            Color(0xFFFF633E),
                            Color(0xFFFFC058),
                            Color(0xFFFFF6B4),
                            Color(0xFFFFC44A),
                            Color(0xFFFF6043),
                        ),
                        center = Offset.Zero,
                    ),
                    startAngle = 0f,
                    sweepAngle = sweep,
                    useCenter = false,
                    topLeft = Offset(-RING_R, -RING_R),
                    size = Size(RING_R * 2, RING_R * 2),
                    style = Stroke(width = 36f, cap = StrokeCap.Round),
                )
                drawArc(
                    color = Color(0x74FFF7CA),
                    startAngle = 0f,
                    sweepAngle = sweep,
                    useCenter = false,
                    topLeft = Offset(-RING_R - 11f, -RING_R - 11f),
                    size = Size((RING_R + 11f) * 2, (RING_R + 11f) * 2),
                    style = Stroke(width = 3f),
                )
            }

            // 60 格刻度（5 格一组加粗）
            for (i in 0 until 60) {
                val b = -HALF_PI + TAU * i / 60f
                val inner = 274f
                val outer = if (i % 5 == 0) 288f else 280f
                drawLine(
                    color = if (i / 60f < u) Color(0xFFFFD699) else Color(0xFF575468),
                    start = Offset(cos(b) * inner, sin(b) * inner),
                    end = Offset(cos(b) * outer, sin(b) * outer),
                    strokeWidth = if (i % 5 == 0) 3.1f else 2.1f,
                )
            }

            // 弧端高光点
            val ha = -HALF_PI + TAU * u
            val hx = cos(ha) * RING_R
            val hy = sin(ha) * RING_R
            drawCircle(Color(0x57FFAF4D), 77f, Offset(hx, hy))
            drawCircle(Color(0xFFFFFAFA.toInt()), 14f, Offset(hx, hy))
        }
    }
}

private fun onCurve(s: Float, at: Float, span: Float): Float =
    smoothstep(at - span, at, s) * (1f - smoothstep(at, at + span * 0.4f, s))
