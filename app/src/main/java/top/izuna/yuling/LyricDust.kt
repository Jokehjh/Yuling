package top.izuna.yuling

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.view.Choreographer
import android.view.View
import kotlin.math.min
import kotlin.random.Random

/**
 * 莫奈歌词页底部往上飘的浮尘：从频谱那条线附近慢慢升起来，飘一阵子淡掉散开。
 * 颜色只取光丝浮光那几套配色，不另造一套；深浅主题各自一个基准亮度。
 */
internal class LyricDustLayer(context: Context) : View(context) {
    private class Mote {
        var base = 0f
        var x = 0f
        var y = 0f
        var life = 0f
        var span = 1f
        var rise = 0f
        var sway = 0f
        var phase = 0f
        var radius = 1f
        var gain = 1f
        var tail = 0f
        var tint = 0
    }

    private val density = resources.displayMetrics.density
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val motes = Array(56) { Mote() }
    private val random = Random(System.nanoTime())
    private var colors = silkPaletteArgb(3)
    private var dark = true
    private var drifting = false
    private var running = false
    private var seeded = false
    private var lastNanos = 0L

    private val tick = object : Choreographer.FrameCallback {
        override fun doFrame(frameTimeNanos: Long) {
            if (!drifting) { running = false; return }
            val last = lastNanos
            lastNanos = frameTimeNanos
            if (last != 0L) advance(min((frameTimeNanos - last) / 1_000_000_000f, 0.05f))
            invalidate()
            Choreographer.getInstance().postFrameCallback(this)
        }
    }

    fun applyPalette(index: Int, night: Boolean) {
        colors = silkPaletteArgb(index)
        dark = night
        invalidate()
    }

    fun setDrifting(on: Boolean) {
        if (drifting == on) return
        drifting = on
        if (!on) {
            running = false
            Choreographer.getInstance().removeFrameCallback(tick)
            return
        }
        if (!seeded && width > 0 && height > 0) {
            seedMotes()
            seeded = true
        }
        lastNanos = 0L
        if (!running) {
            running = true
            Choreographer.getInstance().postFrameCallback(tick)
        }
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        seeded = false
        if (drifting && w > 0 && h > 0) {
            seedMotes()
            seeded = true
        }
    }

    override fun onDetachedFromWindow() {
        running = false
        Choreographer.getInstance().removeFrameCallback(tick)
        super.onDetachedFromWindow()
    }

    private fun seedMotes() {
        for (mote in motes) spawn(mote, staggered = true)
    }

    private fun spawn(mote: Mote, staggered: Boolean) {
        mote.base = random.nextFloat() * width
        mote.x = mote.base
        // 起点压在频谱那条线上，往上飘。
        mote.y = height * (0.93f + random.nextFloat() * 0.09f)
        mote.span = 4.2f + random.nextFloat() * 3.4f
        mote.life = if (staggered) random.nextFloat() * mote.span else 0f
        mote.rise = (34f + random.nextFloat() * 46f) * density
        mote.sway = (2.5f + random.nextFloat() * 6f) * density
        mote.phase = random.nextFloat() * 6.2832f
        mote.radius = (0.8f + random.nextFloat() * 1.15f) * density
        mote.gain = 0.5f + random.nextFloat() * 0.5f
        mote.tail = if (random.nextFloat() < 0.28f) (2.5f + random.nextFloat() * 3.5f) * density else 0f
        mote.tint = random.nextInt(4)
    }

    private fun advance(dt: Float) {
        if (width <= 0 || height <= 0) return
        for (mote in motes) {
            mote.life += dt
            if (mote.life >= mote.span) {
                spawn(mote, staggered = false)
                continue
            }
            mote.y -= mote.rise * dt
            mote.phase += dt * 1.15f
            mote.x = mote.base + kotlin.math.sin(mote.phase.toDouble()).toFloat() * mote.sway
        }
    }

    override fun onDraw(canvas: Canvas) {
        if (!seeded || colors.isEmpty()) return
        val base = if (dark) 0.92f else 0.60f
        paint.strokeCap = Paint.Cap.ROUND
        for (mote in motes) {
            val t = (mote.life / mote.span).coerceIn(0f, 1f)
            // 前 16% 淡入，最后 42% 散掉。
            val fade = min(min(t / 0.16f, 1f), (1f - t) / 0.42f).coerceIn(0f, 1f)
            if (fade <= 0.01f) continue
            val alpha = (fade * mote.gain * base * 255f).toInt().coerceIn(0, 255)
            paint.color = colors[mote.tint % colors.size]
            paint.alpha = alpha
            paint.strokeWidth = mote.radius * 2f
            if (mote.tail > 0f) canvas.drawLine(mote.x, mote.y, mote.x, mote.y + mote.tail, paint)
            canvas.drawCircle(mote.x, mote.y, mote.radius, paint)
        }
    }
}
