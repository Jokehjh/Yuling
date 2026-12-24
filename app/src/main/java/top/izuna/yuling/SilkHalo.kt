package top.izuna.yuling

import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.Shader
import androidx.compose.foundation.Canvas as ComposeCanvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

/*
 * 播放条头像外缘那圈浮光。
 * 花 / 轨道 / 水波 / 蝶翼 四种形态与四套配色来自《浮光 UI · 光丝播放器》（MIT，夏夏的AI灵感），
 * 数值照原片搬过来，只换了绘制后端（Canvas 2D → android.graphics），与幻湖播放条同款；
 * 「电流」是屿灵自己那版丝束。
 */

/** 形态：0 随机、1 花、2 轨道、3 水波、4 蝶翼、5 电流。 */
internal const val SILK_RANDOM = 0
internal const val SILK_FLOWER = 1
internal const val SILK_ORBIT = 2
internal const val SILK_WATER = 3
internal const val SILK_BUTTERFLY = 4
internal const val SILK_CURRENT = 5

internal val SILK_SHAPE_NAMES = arrayOf("随机", "花", "轨道", "水波", "蝶翼", "电流")

/** 四套浮光配色：玫瑰 / 鸢尾 / 冰川 / 琥珀。 */
internal val SILK_PALETTES = arrayOf(
    intArrayOf(0xFF2B033A.toInt(), 0xFFA80F67.toInt(), 0xFFF845A0.toInt(), 0xFFFF9FC7.toInt(), 0xFFFFF2DF.toInt()),
    intArrayOf(0xFF15103A.toInt(), 0xFF5110B3.toInt(), 0xFF9B59FF.toInt(), 0xFFC3BAFF.toInt(), 0xFFECFCFF.toInt()),
    intArrayOf(0xFF051F45.toInt(), 0xFF0D67B3.toInt(), 0xFF18D3E8.toInt(), 0xFFA6F7FF.toInt(), 0xFFEDFFFF.toInt()),
    intArrayOf(0xFF401226.toInt(), 0xFFB33918.toInt(), 0xFFFE843C.toInt(), 0xFFFFD5A0.toInt(), 0xFFFFF7D6.toInt()),
)
internal val SILK_PALETTE_NAMES = arrayOf("玫瑰", "鸢尾", "冰川", "琥珀")
internal val SILK_ACCENTS = intArrayOf(0xFFFF76B9.toInt(), 0xFFAE8AFF.toInt(), 0xFF66DDF5.toInt(), 0xFFFFA964.toInt())

/** 给 Compose 那边（展开卡封面外缘那圈）取同一套颜色：shadow/deep/mid/light/shine。 */
internal fun silkPaletteArgb(palette: Int): IntArray = SILK_PALETTES[palette.coerceIn(0, 3)]

/** 随机形态：按每首歌的 key 取 hash，同一首歌始终同一种。 */
internal fun resolveSilkShape(setting: Int, songKey: String): Int {
    if (setting != SILK_RANDOM) return setting.coerceIn(SILK_FLOWER, SILK_CURRENT)
    var hash = 0
    for (ch in songKey) hash = hash * 31 + ch.code
    return SILK_FLOWER + (hash and 0x7FFFFFFF) % 5
}

@Composable
internal fun SilkHalo(
    modifier: Modifier = Modifier,
    frame: State<Int>,
    dark: Boolean,
    alpha: Float,
    shape: Int,
    palette: Int,
    seed: Int = 42,
    ring: Boolean = true,
) {
    val clock = remember { mutableFloatStateOf(0f) }
    // painter 复用，避免每帧新建 Paint / Path。
    val painter = remember(palette, dark, seed) {
        SilkPainter(SILK_PALETTES[palette.coerceIn(0, 3)], dark, seed)
    }
    val running = alpha > .01f
    LaunchedEffect(running) {
        if (!running) return@LaunchedEffect
        val offset = clock.floatValue
        var first = -1L
        while (true) {
            withFrameNanos { now ->
                if (first < 0L) first = now
                // 跟屏幕刷新走：120Hz 屏每帧都推，浮光不再一顿一顿。
                clock.floatValue = offset + (now - first) / 1e9f
            }
        }
    }
    ComposeCanvas(modifier) {
        frame.value
        if (alpha <= .01f) return@ComposeCanvas
        val side = size.minDimension
        drawIntoCanvas { canvas ->
            painter.paint(canvas.nativeCanvas, clock.floatValue, side, shape, alpha, ring)
        }
    }
}

/** 把原片的绘制原语搬到 android.graphics：grad / fog / point / trace / lighter。 */
private class SilkPainter(
    private val palette: IntArray,
    private val dark: Boolean,
    private val seed: Int,
) {
    private lateinit var c: Canvas
    private var t = 0f
    private val shadow = palette[0]
    private val deep = palette[1]
    private val mid = palette[2]
    // 浅色底上原来的近白高光整条线几乎看不见，浅色改压到主色/次亮档，才拉得出对比。
    private val light = if (dark) palette[3] else palette[2]
    private val shine = if (dark) palette[4] else palette[3]

    /** 浅色底上同样的透明度看着就是淡，逐笔把 alpha 抬起来。 */
    private val boost = if (dark) 1f else 1.85f

    private var rnd = seed.toLong() and 0xFFFFFFFFL
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val line = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeJoin = Paint.Join.ROUND
    }
    private val path = Path()
    private val addMode = PorterDuffXfermode(PorterDuff.Mode.ADD)
    private var qx = 0f
    private var qy = 0f

    private fun rand(): Float {
        rnd = (rnd * 1664525L + 1013904223L) and 0xFFFFFFFFL
        return rnd / 4294967296f
    }

    private fun lighter(on: Boolean) {
        val mode = if (on && dark) addMode else null
        fill.xfermode = mode
        line.xfermode = mode
    }

    private fun point(x: Float, y: Float, r: Float, color: Int, alpha: Float) {
        if (alpha <= .002f) return
        fill.shader = null
        fill.color = color
        fill.alpha = ((alpha * boost).coerceIn(0f, 1f) * 255).toInt()
        c.drawCircle(x, y, max(r, .0012f), fill)
    }

    private fun pointShader(x: Float, y: Float, r: Float, shader: Shader, alpha: Float) {
        fill.shader = shader
        fill.alpha = (alpha.coerceIn(0f, 1f) * 255).toInt()
        c.drawCircle(x, y, max(r, .0012f), fill)
        fill.shader = null
    }

    // 花形态一帧要 30 个 LinearGradient，每帧新建就是在 native 侧反复分配。参数全是几何常量，
    // 按参数缓存后首次之后零分配（Shader 不可变，复用安全）。
    private val shaderCache = HashMap<Long, Shader>()

    private fun lin(
        x1: Float, y1: Float, x2: Float, y2: Float, stops: IntArray, pos: FloatArray? = null,
    ): Shader {
        val key = ((((x1.toRawBits().toLong() * 31 + y1.toRawBits()) * 31 + x2.toRawBits()) * 31 +
            y2.toRawBits()) * 31 + stops.contentHashCode()) * 31 + (pos?.contentHashCode() ?: 0)
        return shaderCache.getOrPut(key) {
            if (pos == null) LinearGradient(x1, y1, x2, y2, stops, null, Shader.TileMode.CLAMP)
            else LinearGradient(x1, y1, x2, y2, stops, pos, Shader.TileMode.CLAMP)
        }
    }

    /** 原片 trace：把参数曲线采样成折线，统一描边。 */
    private fun trace(
        n: Int, from: Float, to: Float, width: Float, shader: Shader?, color: Int, alpha: Float,
        at: (Float) -> Unit,
    ) {
        if (alpha <= .002f) return
        path.reset()
        for (i in 0..n) {
            at(from + (to - from) * i / n)
            if (i == 0) path.moveTo(qx, qy) else path.lineTo(qx, qy)
        }
        if (shader != null) line.shader = shader else {
            line.shader = null
            line.color = color
        }
        line.strokeWidth = max(width, .0006f)
        line.alpha = ((alpha * boost).coerceIn(0f, 1f) * 255).toInt()
        c.drawPath(path, line)
        line.shader = null
    }

    private var unit = 1f
    // 每档一条 float 缓冲：drawLines 一次提交，不建 Path、不做曲线平坦化。
    private val bandPts = Array(8) { FloatArray(16384) }
    private val bandSegs = IntArray(8)
    private val bandAlpha = FloatArray(8)

    /** 采点数按画布像素自适应：播放条那种两百来像素的画布，32 个点纯属浪费。 */
    private fun arcN(n: Int): Int = (n * (unit / 320f).coerceIn(.28f, 1f)).toInt().coerceAtLeast(7)

    /** 把一条参数曲线按线段写进该档缓冲（端点独立成段，不连成网）。 */
    private fun segInto(b: Int, n: Int, from: Float, to: Float, curve: (Float) -> Unit) {
        val a = bandPts[b]
        var p = bandSegs[b] * 4
        val m = arcN(n)
        var lx = 0f
        var ly = 0f
        for (i in 0..m) {
            curve(from + (to - from) * i / m)
            if (i == 0) {
                lx = qx
                ly = qy
            } else {
                if (p + 4 > a.size) break
                a[p] = lx
                a[p + 1] = ly
                a[p + 2] = qx
                a[p + 3] = qy
                p += 4
                lx = qx
                ly = qy
            }
        }
        bandSegs[b] = p / 4
    }

    /** 一次把一整档的线段画完。 */
    private fun strokeSegs(b: Int, shader: Shader?, color: Int, width: Float) {
        val n = bandSegs[b]
        val alpha = bandAlpha[b]
        if (n <= 0 || alpha <= .002f) return
        line.shader = shader
        if (shader == null) line.color = color
        line.strokeWidth = max(width, .0006f)
        line.alpha = ((alpha * boost).coerceIn(0f, 1f) * 255).toInt()
        c.drawLines(bandPts[b], 0, n * 4, line)
        line.shader = null
    }

    private fun at(x: Float, y: Float) {
        qx = x
        qy = y
    }

    fun paint(canvas: Canvas, t: Float, side: Float, shape: Int, alpha: Float, ring: Boolean = true) {
        // 复用一个 painter：每帧只换画布和时钟，随机序列从头起，形状才稳定不抖。
        this.c = canvas
        this.t = t
        rnd = seed.toLong() and 0xFFFFFFFFL
        c.save()
        c.translate(side * .5f, side * .5f)
        // 与幻湖播放条同一比例：min(w/2.52, h/2.06) * .85，闭合环落在 .662 处。
        val size = side / 2.52f * .85f
        unit = size
        c.scale(size, size)
        // 深色走添加混合会自己提亮，浅色是正常合成，压一点免得糊成一片。
        val fade = alpha.coerceIn(0f, 1f) * if (dark) 1f else .95f
        c.saveLayerAlpha(-1.35f, -1.35f, 1.35f, 1.35f, (fade * 255).toInt())
        lighter(true)
        when (shape) {
            SILK_ORBIT -> orbit()
            SILK_WATER -> water()
            SILK_BUTTERFLY -> butterfly()
            SILK_CURRENT -> current()
            else -> flower()
        }
        // 头像外缘那圈琥珀金：轨道用自己的盘面当底，其余形态连暗底一起铺。
        // 展开卡里封面是圆角方块，套圆环会从四角里穿出去，那边只留翅膀与微尘。
        if (ring) outerRing()
        // 外围微尘：纯小圆点，不带任何模糊/光晕层，只做颗粒感。
        dust(if (dark) 18 else 20, .70f, .70f)
        c.restore()
        c.restore()
    }

    /** 外围稀薄的发光微尘。 */
    private fun dust(n: Int, rx: Float, ry: Float) {
        for (i in 0 until n) {
            val a = TAU * rand()
            val r = .45f + rand() * .7f
            val x = cos(a) * rx * r + .025f * sin(i + t)
            val y = sin(a) * ry * r + .021f * cos(i * 3 + t)
            val strength = rand().pow(3)
            val k = .45f + .55f * sqSin(i + t)
            val core = .0012f + strength * .0048f
            val glow = (.20f + strength * .78f) * k
            if (i % 3 == 0) spark(x, y, core * 2.7f, if (i % 6 == 0) light else mid, glow)
            else point(x, y, core, if (rand() < .3f) shine else mid, glow)
        }
    }

    private fun sqSin(a: Float): Float {
        val v = sin(a)
        return v * v
    }

    // ── 花 ────────────────────────────────────────────────────────────────
    private fun flower() {
        val layers = arrayOf(
            floatArrayOf(6f, 1.00f, .22f, .33f),
            floatArrayOf(5f, .714f, .76f, .55f),
            floatArrayOf(4f, .438f, .35f, .61f),
        )
        c.save()
        c.rotate(mDeg(-.12f + .045f * sin(t * .74f)))
        c.scale(1f, .898f)
        val detailN = floor(75 * DETAIL).toInt()
        for (layer in 0 until 3) {
            val count = layers[layer][0].toInt()
            val rad = layers[layer][1]
            val offset = layers[layer][2]
            val twist = layers[layer][3]
            for (j in 0 until count) {
                val ang = TAU * j / count + offset + .05f * sin(19f * j + layer) + .048f * sin(t * .38f + layer + .51f * j)
                val sx = cos(ang)
                val sy = sin(ang)
                val lean = ang * 2.4f + layer * .8f + t * .74f
                val radius = rad * (.943f + .075f * sin(j * 2f + layer + 1.2f) + .038f * sin(t + .37f * j))
                val wide = (3.95f + .38f * cos(j * 2f)) / count

                fun petal(s: Float, v: Float) {
                    val f1 = ang + v * wide * (.44f + .775f * s) + twist * (s - 1f) * 1.87f +
                        .146f * sin(4f * s + v * 2f + lean) * s + .086f * sin(6f * v + lean + .32f) * s * s
                    val fall = .255f + .745f * sqrt(max(.000001f, 1f - abs(v).pow(2.83f)))
                    val f = (.983f + .056f * sin(6.8f * v + lean) + .042f * sin(3.1f * v + ang)) * fall
                    val z = sin(PI.toFloat() * .93f * s) * (.24f + .14f * sin(v * 4f + lean)) -
                        .21f * v * v * s + .116f * cos(lean + 3f * v) * s * s
                    val rr = radius * (s * f + .072f * sin(v * 5f + lean) * s * s * fall)
                    val shift = 1f + .13f * z
                    at(rr * cos(f1) * shift + .09f * z * rad * fall, rr * sin(f1) * shift - .48f * z * rad * fall)
                }

                val hue = (cos(ang + 1.8f) + 1f) * .5f
                val front = lin(-sx * .065f, -sy * .065f, sx * radius, sy * radius,
                    intArrayOf(shadow, deep, mid, light, shine))
                val dye = lin(-sy * radius * .67f, sx * radius * .67f, sy * radius * .72f, -sx * radius * .72f,
                    intArrayOf(mid, shadow, deep, light, mid))

                lighter(false)
                path.reset()
                for (k in 0..45) {
                    petal(k / 45f, -1f)
                    if (k == 0) path.moveTo(qx, qy) else path.lineTo(qx, qy)
                }
                for (k in 1..64) {
                    petal(1f, k / 32f - 1f)
                    path.lineTo(qx, qy)
                }
                for (k in 45 downTo 0) {
                    petal(k / 45f, 1f)
                    path.lineTo(qx, qy)
                }
                path.close()
                fill.shader = dye
                fill.color = mid
                fill.alpha = 0
                c.drawPath(path, fill)
                fill.shader = null
                lighter(true)

                // 原来每条花脉单独 drawPath：15 片花瓣 × 123 条 ≈ 1890 次极细描边、9.3 万次 petal 采样，
                // 主线程光栅化被吃满就是全局掉帧的来源。改成按亮度分 4 档、同档的弧并成一条 Path
                // 一次描完（drawPath 降到每片 8 次），采点数再按画布像素自适应。
                for (b in 0 until 8) {
                    bandSegs[b] = 0
                    bandAlpha[b] = 0f
                }
                for (i in 0..detailN) {
                    val k = (i + (rand() - .5f) * .7f) / detailN
                    val v = .996f * sin((k - .5f) * PI.toFloat())
                    val cs = .5f + .5f * cos(v * 6f + ang * 2.4f + t * .54f)
                    val glow = .13f + .87f * (cs * cs)
                    val a = (.023f + .135f * glow) * (.65f + rand() * .47f)
                    val b = (a * 4f).toInt().coerceIn(0, 3)
                    if (a > bandAlpha[b]) bandAlpha[b] = a
                    segInto(b, 32, .07f, 1f) { s -> petal(s, v) }
                }
                for (b in 0 until 4) strokeSegs(b, front, mid, .0021f / DETAIL)
                val dyeN = (detailN * 1.04f).toInt()
                for (i in 0..dyeN) {
                    val k = (i + (rand() - .5f) * .91f) / (detailN * 1.04f)
                    val s = 1f - .95f * max(0f, 1f - k).pow(2.05f)
                    val d = .194f * (.40f + k) * (.64f + rand() * .65f)
                    val b = (d / .1945f * 4f).toInt().coerceIn(0, 3)
                    if (d > bandAlpha[4 + b]) bandAlpha[4 + b] = d
                    segInto(4 + b, 60, -1f, 1f) { v -> petal(s, sin(v * PI.toFloat() * .5f)) }
                }
                for (b in 0 until 4) strokeSegs(4 + b, dye, mid, .0033f / DETAIL)
                val edge = lin(-sy * radius * .66f, sx * radius * .66f, sy * radius * .66f, -sx * radius * .66f,
                    intArrayOf((shadow and 0x00FFFFFF) or 0x36000000, light, shine, mid, (deep and 0x00FFFFFF) or 0x21000000))
                trace(110, -1f, 1f, .012f, edge, mid, .088f) { v -> petal(1f, sin(v * PI.toFloat() / 2f)) }
                trace(120, -1f, 1f, .0028f, edge, mid, .34f + hue * .28f) { v -> petal(1f, sin(v * PI.toFloat() / 2f)) }
                for (i in 0 until 5) {
                    val v = rand() * 1.76f - .88f
                    petal(.987f + rand() * .04f, v)
                    spark(qx, qy, rand() * .0044f + .0022f, if (i % 2 == 0) light else mid, .6f + rand() * .3f)
                }
            }
        }
        for (i in 0 until 75) {
            val a = rand() * TAU
            val r = rand() * .148f
            val px = cos(a) * r
            val py = sin(a) * r
            if (i % 2 == 0) spark(px, py, .0014f + rand() * .0044f, light, .4f + rand() * .5f)
            else point(px, py, .0014f + rand() * .0046f, shine, .35f + rand() * .5f)
        }
        c.restore()
    }

    // ── 轨道 ──────────────────────────────────────────────────────────────
    private fun orbit() {
        c.save()
        c.rotate(mDeg(-.39f + .051f * sin(t * .75f)))
        val R = .662f
        val yaw = t * .213f
        val pitch = .28f + .078f * sin(.58f * t)
        val m = .76f + .18f * cos(t * .41f)
        val glowX = .59f * cos(yaw - 1.1f)
        val glowY = .59f * sin(yaw - 1.1f)
        val count = floor(DETAIL * 148).toInt()

        fun plane(a: Float, r: Float) {
            at(cos(a) * r, sin(a) * pitch * r - .012f * r * cos(a + yaw))
        }

        val gradRing = lin(-1.18f, 0f, 1.21f, 0f, intArrayOf(light, mid, shine, deep, light))

        fun rings(front: Boolean) {
            val offset = if (front) 0f else PI.toFloat()
            for (j in 0 until count) {
                val k = j.toFloat() / count
                val r = .791f + k * .392f
                val v = .066f + .92f * (.5f + .5f * sin(11.2f * k + .55f)).pow(4) +
                    .32f * (.5f + .5f * cos(44f * k)).pow(2)
                trace(85, offset, offset + PI.toFloat(), .0025f / DETAIL, gradRing, mid,
                    (.032f + .19f * v) * (.62f + .48f * rand())) { a -> plane(a, r) }
            }
            for (r in floatArrayOf(.785f, .854f, 1.02f, 1.205f)) {
                trace(126, offset, offset + PI.toFloat(), .003f, gradRing, mid, .63f) { a -> plane(a, r) }
            }
            for (i in 0 until 210) {
                val a = offset + PI.toFloat() * ((rand() + t * .059f) % 1f)
                val radius = .79f + rand() * .4f
                plane(a, radius + .002f * sin(i + t))
                val a2 = .26f + rand() * .7f
                if (i % 4 == 0) spark(qx, qy, .0018f + .0042f * rand(), light, a2)
                else point(qx, qy, .001f + .0034f * rand(), if (i % 3 != 0) light else shine, a2 * .8f)
            }
        }

        rings(false)

        c.save()
        path.reset()
        path.addCircle(0f, 0f, R, Path.Direction.CW)
        c.clipPath(path)
        lighter(false)
        fill.shader = RadialGradient(-.26f, .16f, R,
            intArrayOf(0xFF05020C.toInt(), shadow, deep, mid), floatArrayOf(0f, .52f, .86f, 1f), Shader.TileMode.CLAMP)
        fill.alpha = 255
        c.drawRect(-1f, -1f, 1f, 1f, fill)
        fill.shader = null
        lighter(true)
        val aurora = lin(-R, -.3f, R, .4f, intArrayOf(mid, deep, light, shine, deep))
        val n = (228 * DETAIL).toInt()
        for (i in 0..n) {
            val p = i.toFloat() / n
            val lat = (p - .5f) * PI.toFloat()
            val r = R * cos(lat)
            val a = .115f + .23f * (.5f + .5f * cos(21f * p + 1.1f * sin(4f * p + t * .45f))).pow(2)
            trace(48, 0f, 1f, .0019f / DETAIL, aurora, mid, a * (.39f + rand() * .52f)) { v ->
                val q = PI.toFloat() * v
                val x = r * cos(q)
                val z = r * sin(q)
                val v1 = .20f * sin(6.4f * x + lat * 4f + t * .58f) + .086f * cos(lat * 7.3f + 7f * x + t * .8f)
                at(x, R * sin(lat) * .97f + z * (.24f + v1))
            }
        }
        c.rotate(mDeg(yaw - 1.1f))
        for (i in 0 until 34) {
            val k = i / 33f
            trace(124, -1.8f + k * .65f, 1.76f - k * 1.1f, .0026f, null, light, (1f - k) * .96f) { a ->
                at(cos(a) * (R - .055f * k * k), sin(a) * (R - .055f * k * k))
            }
        }
        c.restore()

        trace(144, 0f, TAU, .0055f, null, shine, .74f) { a -> at(R * cos(a), R * sin(a)) }
        rings(true)

        plane((.45f + t * .35f) % PI.toFloat(), .875f)
        halo(qx, qy, .118f, light, .95f)
        halo(glowX * 1.135f, glowY * 1.135f, .24f, mid, m)

        plane(t * .47f - 1.1f, 1.31f)
        val moonX = qx
        val moonY = qy
        if (moonX * moonX + moonY * moonY > .47f || moonY > 0f) {
            lighter(false)
            val lunar = RadialGradient(moonX, moonY, .049f,
                intArrayOf(shadow, deep, light), floatArrayOf(0f, .61f, 1f), Shader.TileMode.CLAMP)
            pointShader(moonX, moonY, .049f, lunar, 1f)
            lighter(true)
        }
        c.restore()
    }

    private fun halo(x: Float, y: Float, r: Float, color: Int, a: Float) {
        point(x, y, r * .065f, shine, a)
    }

    // ── 水波 ──────────────────────────────────────────────────────────────
    private fun water() {
        c.save()
        c.rotate(mDeg(-.136f + .042f * sin(t * .58f)))
        val amp = t * .59f
        for (band in 0 until 4) {
            val flip = if (band % 2 == 1) 1f else -1f
            val col = lin(-1.28f, 0f, 1.28f, 0f, intArrayOf(
                deep and 0x00FFFFFF,
                (mid and 0x00FFFFFF) or 0xA0000000.toInt(),
                if (band % 2 == 1) light else deep,
                if (band % 2 == 1) mid else shine,
                light,
                (mid and 0x00FFFFFF) or 0xBD000000.toInt(),
                deep and 0x00FFFFFF,
            ))
            val phase = band * 1.21f + amp

            fun wave(a: Float, v: Float) {
                val x = (a - .5f) * 2.6f
                val h = max(0f, sin(PI.toFloat() * a)).pow(.76f)
                val y = .38f * sin(4.35f * x + phase + 1.7f * v) + .27f * cos(2.46f * x + band + amp * .51f) +
                    .15f * sin(7.11f * x + v * 3.82f - amp + band * .21f) + v * .21f
                val curl = .25f * cos(phase - x * 2.7f + 3.85f * v)
                at(x + curl * h, (.19f * flip + .84f * y) * h)
            }

            val count = (162 * DETAIL).toInt()
            for (i in 0 until count) {
                val k = i.toFloat() / count
                val v = cos(PI.toFloat() * k) * .52f
                val fade = .63f + .34f * cos(v * 3f + band)
                trace(110, 0f, 1f, .003f / DETAIL, col, mid,
                    (.114f + .12f * k.pow(2)) * fade * (.6f + .5f * rand())) { a -> wave(a, v) }
            }
            trace(156, 0f, 1f, .009f, col, mid, .103f) { a -> wave(a, .52f) }
            trace(156, 0f, 1f, .0035f, col, mid, .49f) { a -> wave(a, -.52f) }
            for (i in 0 until 180) {
                val u = (rand() + .058f * t) % 1f
                val v = rand() - .5f
                wave(u, v)
                val jitter = (rand() - .5f) * .08f
                val drop = (.25f + rand() * .7f) * sin(PI.toFloat() * u)
                if (i % 5 == 0) spark(qx, qy + jitter, .0018f + rand() * .0026f, light, drop)
                else point(qx, qy + jitter, .001f + rand() * .0026f, shine, drop)
            }
        }
        c.restore()
    }

    // ── 蝶翼 ──────────────────────────────────────────────────────────────
    /**
     * 蝶翼照幻湖原片（glowSilk.ts 的 butterfly）逐行搬过来：
     * 前翼 + 后翼各一片，翼膜是低透明度的纱面，靠上百根细脉叠出「扇形纱翼」的质感，
     * 翼缘两道勾边、每片翼七根主脉加翅斑、边上撒鳞粉，头部一点点亮。
     * 与原片只有两处不同：不铺任何雾状光（主人不要雾），节奏放慢（轻微开合）。
     */
    private fun butterfly() {
        // 原片是 cos(t*1.68) 的快扇，这里放到 .9，只是轻轻开合
        val beat = cos(t * .9f)
        c.save()
        // README 要的「轻微上下浮起」：整体慢慢浮一点，不做左右摆
        c.translate(0f, .014f * sin(t * .75f))
        c.rotate(mDeg(-.112f + .044f * cos(.9f * t)))
        val n = floor(130f * DETAIL).toInt()
        for (side in intArrayOf(-1, 1)) {
            c.save()
            c.scale(side * (.969f + .048f * beat + .038f * side * sin(t)), 1f)
            wing(big = true, beat = beat, n = n)
            wing(big = false, beat = beat, n = n)
            c.restore()
            // 触须
            trace(26, 0f, 1f, .005f, null, light, .94f) { s ->
                at(side * s * (.04f + s * .204f), -.125f - .31f * s - .034f * sin(4f * s))
            }
            // 头部一点点亮（原片是雾，这里只留亮核）
            point(.245f * side, -.41f, .045f, light, .34f)
            point(.245f * side, -.41f, .016f, shine, .55f)
        }
        c.restore()
        // 躯干
        lighter(false)
        path.reset()
        path.addOval(-.031f, .048f - .231f, .031f, .048f + .231f, Path.Direction.CW)
        fill.shader = lin(-.036f, 0f, .036f, 0f, intArrayOf(light, shadow, mid, shine))
        fill.alpha = (if (dark) .99f else .92f).times(255).toInt()
        c.drawPath(path, fill)
        fill.shader = null
        lighter(true)
        point(0f, -.14f, .030f, light, .95f)
        point(0f, -.183f, .012f, shine, .9f)
    }

    /** 原片 wingAt：翼面参数曲面（v 沿翼缘走，r 从翅根到翼缘）。 */
    private fun wingAt(v: Float, r: Float, big: Boolean, beat: Float) {
        val p = PI.toFloat()
        val f = sin(p * v)
        val flute = .035f * cos(12f * p * v + .2f) * f
        val wx: Float
        val wy: Float
        if (big) {
            wx = (.105f + 1.1f * f.pow(.64f) + .26f * v + flute) * (.93f + .034f * beat)
            wy = -.148f - .594f * sin(p * v + .46f) + .277f * v + .036f * cos(11f * p * v) * f
        } else {
            wx = .16f + .644f * f.pow(.63f) + .085f * (1f - v) + flute * .96f
            wy = .125f + .514f * sin(p * v - .87f) + .193f * v + .126f * f * f * cos(v * 4.3f) + flute
        }
        val u = sin(p * r)
        val fold = .04f * sin(v * 6.44f + r * 2.64f + t * .43f) * u
        at(
            .013f + r * wx - .096f * u + fold,
            .012f + r * wy + (if (big) -.105f else .104f) * u + fold + .032f * r * beat,
        )
    }

    /** 一片翼：纱面 + 细脉 + 主脉翅斑 + 翼缘勾边 + 鳞粉。 */
    private fun wing(big: Boolean, beat: Float, n: Int) {
        // 纱面：低透明度铺一层，密脉才有东西可叠
        path.reset()
        for (i in 0..128) {
            wingAt(i / 128f, 1f, big, beat)
            if (i == 0) path.moveTo(qx, qy) else path.lineTo(qx, qy)
        }
        path.close()
        // 原片翼膜是正常合成铺底，只有脉走 lighter
        lighter(false)
        fill.shader = lin(.05f, .02f, 1f, -.62f, intArrayOf(deep, mid, mid, light))
        // 浅色底上原片那档太淡（主人看的就是糊成一片），这里加重到能看清琥珀金
        fill.alpha = (if (dark) (.40f * 255).toInt() else 0)
        c.drawPath(path, fill)
        fill.shader = null
        lighter(true)
        // 细脉：r 逐层散开，叠成扇形纱（深色底上要抬一档，否则整片糊成黑的）
        // 脉的浓度：浅色要明显加重（trace 里还有 boost 1.85，折算后约 2.9 倍）
        val lift = if (dark) 1.2f else 1.3f
        for (i in 0 until n) {
            val r = .076f + .924f * sin(i.toFloat() / n * PI.toFloat() * .5f)
            val a = (.5f + .5f * sin(r * 22f)).pow(2)
            trace(48, 0f, 1f, .0026f, null, mid, (.06f + .085f * a) * lift) { v -> wingAt(v, r, big, beat) }
        }
        // 沿翼缘方向的短脉
        for (i in 0 until n) {
            val v = (i + .6f) / n
            val rays = .1f + .146f * (.5f + .5f * cos(v * 38f + 1.16f)).pow(3)
            trace(18, 0f, 1f, .0026f, null, if (big) deep else mid, rays * (.48f + .45f * rand()) * lift) { r ->
                wingAt(v, r, big, beat)
            }
        }
        // 七根主脉 + 翅斑
        for (i in 0 until 7) {
            val v = .061f + i * .147f
            trace(22, 0f, 1f, .0032f, null, mid, .32f * lift) { r -> wingAt(v, r, big, beat) }
            wingAt(v, .871f, big, beat)
            point(qx, qy, .0098f + rand() * .0065f, light, .92f)
        }
        // 翼缘两道勾边
        trace(96, 0f, 1f, .0047f, null, mid, .94f) { v -> wingAt(v, 1f, big, beat) }
        trace(96, 0f, 1f, .0023f, null, mid, .49f) { v -> wingAt(v, .953f, big, beat) }
        // 鳞粉
        for (i in 0 until 90) {
            val v = rand()
            val r = .76f + rand() * .255f
            wingAt(v, r, big, beat)
            point(qx, qy, .001f + .0042f * rand(), shine, .12f + rand() * .5f)
        }
    }

    // ── 电流（屿灵自己那版丝束）────────────────────────────────────────────
    private fun current() {
        val rot = .10f * t
        for (layer in CURRENT_LAYERS) {
            val count = layer[0].toInt()
            // 画布是 2.35 倍头像，原来的半径会把丝束甩出很远，压到贴着头像边长出来。
            val near = layer[1] * .66f
            val far = layer[2] * .66f
            val dim = layer[3]
            val dir = layer[4]
            for (i in 0 until count) {
                val k = rand()
                val a0 = TAU * i / count + rot * dir + .20f * sin(t * .35f + i * .77f)
                val low = near * (.99f + .03f * sin(i * 2.3f))
                val high = far - (far - near) * .45f * (1f + sin(i * 1.9f + t * .6f))
                val curl = (.4f + .6f * k) * if (i % 2 == 0) 1f else -1f
                val wobble = curl * .10f * (.8f + .2f * sin(t * .7f + i))
                val phase = .5f + .5f * sin(t * .85f + i * .63f)
                val color = if (i % 4 == 0) light else mid
                // 深色底上细丝会糊掉，深色把每根丝提亮加粗（浅色反馈可以，不动）。
                val a = if (dark) dim * (1.18f + .78f * phase) else dim * (.78f + .42f * phase)
                trace(12, 0f, 1f, if (dark) .0062f else .0058f, null, color, a) { u ->
                    val rr = low + (high - low) * u
                    val ang = a0 + (wobble * sin(PI.toFloat() * u) + .014f * sin(6f * u + i * .9f)) / max(rr, .001f)
                    at(cos(ang) * rr, sin(ang) * rr)
                }
            }
        }
        point(0f, 0f, .002f, shine, .5f)
    }

    /** 头像外缘一圈闭合亮环：底晕 + 主环 + 亮芯，三个半径叠出金属感。 */
    private fun outerRing() {
        val edge = lin(-.7f, -.7f, .7f, .7f, intArrayOf(mid, light, shine, mid, deep, light))
        trace(168, 0f, TAU, .016f, edge, mid, 1f) { a -> at(.662f * cos(a), .662f * sin(a)) }
        trace(168, 0f, TAU, .0055f, null, light, .95f) { a -> at(.655f * cos(a), .655f * sin(a)) }
        trace(168, 0f, TAU, .0022f, null, shine, .9f) { a -> at(.648f * cos(a), .648f * sin(a)) }
    }

    /** 发光粒子：一点亮芯 + 两圈柔晕，比一个硬圆点更像光。 */
    private fun spark(x: Float, y: Float, r: Float, color: Int, alpha: Float) {
        if (alpha <= .002f) return
        point(x, y, r * .6f, shine, (alpha * 1.15f).coerceAtMost(1f))
    }

    private companion object {
        const val TAU = (PI * 2).toFloat()
        /** 细节档：0.65 → 0.80，脉与粒子的采样数一起抬，120Hz 下也不掉帧。 */
        const val DETAIL = .8f
        /** 弧度换 android.graphics 要的角度。 */
        const val RAD2DEG = 57.29578f

        val CURRENT_LAYERS = arrayOf(
            floatArrayOf(170f, 1.00f, 1.16f, .55f, 1f),
            floatArrayOf(92f, 1.06f, 1.42f, .46f, -1f),
            floatArrayOf(34f, 1.24f, 1.72f, .30f, 1f),
        )
    }
}

private fun mDeg(radians: Float) = radians * 57.29578f
