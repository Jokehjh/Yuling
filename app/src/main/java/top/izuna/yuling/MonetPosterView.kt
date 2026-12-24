package top.izuna.yuling

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.view.MotionEvent
import android.view.View
import android.view.animation.PathInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import com.lab.hv.NowPlayingLyricsTickerView
import com.lab.hv.util.AppStrings
import top.izuna.yuling.bridge.FoliaBridge
import top.izuna.yuling.bridge.MonetOptions
import top.izuna.yuling.bridge.MonetTickerLine
import top.izuna.yuling.bridge.NebbiaOptions
import top.izuna.yuling.bridge.PlaybackSnapshot
import top.izuna.yuling.bridge.TransportState
import kotlin.math.abs
import kotlin.math.roundToInt
import kotlin.math.roundToLong

/** How far the reported clock may stray from ordinary playback before it counts as a seek. */
private const val SEEK_DRIFT_MS = 700L

/** Both children share the poster's pixel coordinate system. The ticker owns only the lyric rail. */
internal class MonetPosterView(context: Context, bridge: FoliaBridge) : FrameLayout(context) {
    val poster = MonetView(context, bridge)

    /** 画布下面垫了自定义背景时，让 Rust 把纸色清成全透明。 */
    fun paperTransparent(on: Boolean) = poster.paperTransparent(on)

    /** 自定义背景：把 Kotlin 磨好砂的一帧交给原生铺在画布最底下。 */
    fun backdropFrame(width: Int, height: Int, pixels: ByteArray) = poster.backdropFrame(width, height, pixels)

    fun clearBackdrop() = poster.backdropFrame(0, 0, ByteArray(0))
    private val transitionSnapshot = ImageView(context).apply {
        scaleType = ImageView.ScaleType.FIT_XY
        alpha = 0f
        visibility = View.GONE
        isClickable = false
        isFocusable = false
    }
    private var snapshotBitmap: Bitmap? = null
    private var ticker: NowPlayingLyricsTickerView? = null
    /** 滑动歌词时浮出来的「单句定位条」：整首进度 + 这句时间 + 播放钮。 */
    private var seekPill: LyricSeekPill? = null
    private var pillSource = -1
    private var pillProbing = false
    /** 松手后还留一会儿，够点那颗播放钮。 */
    private var pillHoldUntil = 0L
    private val pillProbe = object : Runnable {
        override fun run() {
            val view = ticker
            if (view == null || !isAttachedToWindow) {
                pillProbing = false
                return
            }
            val visible = view.visibility == View.VISIBLE && view.width > 0
            if (visible && view.isManualBrowsing) {
                val anchor = view.browseAnchorSourceIndex
                val ms = if (anchor >= 0) view.getSeekTimeForSource(anchor) else -1L
                if (anchor >= 0 && ms >= 0L) {
                    if (anchor != pillSource) showSeekPill(anchor, ms) else refreshPill()
                    pillHoldUntil = android.os.SystemClock.uptimeMillis() + 2600L
                }
            } else if (seekPill?.visibility == View.VISIBLE &&
                android.os.SystemClock.uptimeMillis() > pillHoldUntil) {
                hideSeekPill()
            }
            postDelayed(this, if (visible) 16L else 160L)
        }
    }
    /** 彩虹歌词：只有莫奈并且用户开了开关才逐字换色。 */
    private var rainbowLyrics = false
    private var tickerShown = false
    private var bounds: List<Float>? = null
    private var owner: ArtworkOwner? = null
    private var style = "monet"
    private var dark = false
    private var active = false
    private var playing = false
    private var position = 0L
    private var clockStampUptime = 0L
    private var rowGeneration = 0L
    private var rowsReady = false
    private var rowsFailed = false
    private var posterStatus = 0
    private var viewport = LyricsViewport()
    // FLIP only the retained rail's presentation. Text is measured once at the final
    // width; Rust springs carry position/velocity through another resize mid-flight.
    private val railMotion = Array(5) { doubleArrayOf(0.0, 0.0) }
    private val railTarget = DoubleArray(5)
    private val railClip = android.graphics.Rect()
    private var railInitialized = false
    // A lyric tap or a progress jump must snap the rail once, never ease it for seconds.
    private var seekSnapPending = false
    private var railAnimating = false
    private var railFrameTime = 0L
    private val railClock get() = android.view.Choreographer.getInstance()
    private val railFrame = object : android.view.Choreographer.FrameCallback {
        override fun doFrame(now: Long) {
            // dt 必须夹住：掉一帧、GC 卡一下或切回前台时 now-railFrameTime 可能是几百毫秒，
            // 弹簧用这么大的步长走一步会直接过冲，那块歌词就整体上下弹一下——正是"整块抖"。
            // 上限按 40fps 给，慢一点也比过冲强；下限防 0。
            val dt = if (railFrameTime == 0L) 1.0 / 120.0
                     else ((now - railFrameTime) / 1e9).coerceIn(1.0 / 240.0, 1.0 / 40.0)
            railFrameTime = now
            var moving = false
            for (i in 0..4) moving = MotionKernel.travel(railMotion[i], railTarget[i], dt, 14.0, true) || moving
            railAnimating = moving
            applyRailTransform()
            if (moving) railClock.postFrameCallback(this)
        }
    }

    private fun applyRailTransform() {
        ticker?.apply {
            pivotX = 0f; pivotY = 0f
            // Preserve glyph proportions. The viewport changes independently of font
            // scale; stretching a portrait-height rail into landscape distorts text.
            val fontScale = (railMotion[4][0]/railTarget[4].coerceAtLeast(1.0)).toFloat().coerceAtLeast(.01f)
            // 收尾时 1.0x 常常是 0.99998 这种值。只要不是整 1，View 就会走一遍变换矩阵，整块
            // 字形每帧重新采样——看着就是字在原地抖。足够接近就落回精确的 1 / 0。
            val settledScale = if (Math.abs(fontScale - 1f) < 0.002f) 1f else fontScale
            val tx = (railMotion[0][0]-railTarget[0]).toFloat().let { if (Math.abs(it) < 0.5f) 0f else it }
            val ty = (railMotion[1][0]-railTarget[1]).toFloat().let { if (Math.abs(it) < 0.5f) 0f else it }
            translationX = tx
            translationY = ty
            scaleX = settledScale
            scaleY = settledScale
            railClip.set(0, 0, (railMotion[2][0]/fontScale).roundToInt().coerceAtLeast(1),
                (railMotion[3][0]/fontScale).roundToInt().coerceAtLeast(1))
            clipBounds = if (railAnimating) railClip else null
            if (!railAnimating) {
                translationX=0f; translationY=0f; scaleX=1f; scaleY=1f
            }
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        if (!pillProbing && ticker != null) {
            pillProbing = true
            postDelayed(pillProbe, 200L)
        }
        if (railInitialized && rowsReady && !railAnimating) {
            railAnimating=true; railFrameTime=0L
            railClock.postFrameCallback(railFrame)
        }
    }

    override fun onDetachedFromWindow() {
        railClock.removeFrameCallback(railFrame)
        railAnimating = false
        super.onDetachedFromWindow()
    }
    var report: (Int) -> Unit = {}

    init {
        AppStrings.init(context)
        addView(poster, LayoutParams(-1, -1))
        addView(transitionSnapshot, LayoutParams(-1, -1))
        poster.onRail = { geometry, lines ->
            if (geometry != null) bounds = geometry
            if (lines != null) replaceRows(lines) else geometry?.let { placeTicker() }
        }
        poster.report = {
            posterStatus = it
            publish()
        }
        poster.onPortraitVerticalTouch = { event ->
            val view = ticker
            if (style == "monet" && !viewport.landscape && rowsReady && view != null && view.visibility == View.VISIBLE) {
                val copy = android.view.MotionEvent.obtain(event)
                copy.offsetLocation(-view.left.toFloat(), -view.top.toFloat())
                val handled = view.onTouchEvent(copy)
                copy.recycle()
                handled
            } else {
                false
            }
        }
    }

    private fun replaceRows(lines: List<MonetTickerLine>) {
        resetTicker()
        if (lines.isEmpty()) return
        val prepareStarted = android.os.SystemClock.uptimeMillis()
        android.util.Log.i("FoliaLyrics", "Preparing ${lines.size} received lyric lines")
        // Keep the original row pools, spring chain and parse executor across songs.
        val view = ticker ?: NowPlayingLyricsTickerView(context).also {
            ticker = it
            it.visibility = View.INVISIBLE
            it.applyDarkMode(dark)
            it.setRainbowLyrics(rainbowLyrics)
            it.setOnLyricSeekListener { ms -> seekSnapPending = true; poster.seek(ms) }
            it.setOnBlankTapListener {
                hideSeekPill()
                poster.onBackgroundTap()
            }
            // 定位条只跟手动滑动走，点歌词不再触发任何跳转。
            if (!pillProbing) {
                pillProbing = true
                postDelayed(pillProbe, 200L)
            }
            addView(it, LayoutParams(0, 0))
        }
        placeTicker()
        view.setPlaybackState(position, playing && active, true)
        val generation = rowGeneration
        view.setOnLyricsErrorListener {
            if (generation == rowGeneration) {
                view.setOnRowsReadyListener(null)
                rowsReady = false
                rowsFailed = true
                poster.setTickerReady(false)
                publish()
            }
        }
        view.setOnRowsReadyListener {
            if (generation == rowGeneration && !view.isLyricsParsePending && view.hasPreparedRows()) {
                view.setOnRowsReadyListener(null)
                view.setPlaybackState(position, playing && active, true)
                view.prepareForRevealFrame {
                    if (generation == rowGeneration && !rowsFailed) {
                        rowsReady = true
                        android.util.Log.i("FoliaLyrics", "Lyric rows ready in ${android.os.SystemClock.uptimeMillis() - prepareStarted} ms")
                        poster.setTickerReady(true)
                        publish()
                    }
                }
            }
        }
        view.setMonetLines(lines)
    }

    private fun showSeekPill(sourceIndex: Int, seekMs: Long) {
        val view = ticker ?: return
        val density = resources.displayMetrics.density
        val pill = seekPill ?: run {
            val created = LyricSeekPill(context)
            created.onPlay = { ms ->
                seekSnapPending = true
                poster.seek(ms)
                hideSeekPill()
            }
            val lp = LayoutParams(0, 0)
            lp.gravity = android.view.Gravity.LEFT or android.view.Gravity.TOP
            addView(created, lp)
            seekPill = created
            created
        }
        pillSource = sourceIndex
        pill.applyTheme(dark)
        pill.configure(seekMs, view.lyricTailTimeMs)
        val w = (136 * density).roundToInt()
        val h = (34 * density).roundToInt()
        val lp = pill.layoutParams as LayoutParams
        if (lp.width != w || lp.height != h) {
            lp.width = w
            lp.height = h
            lp.leftMargin = 0
            lp.topMargin = 0
            pill.layoutParams = lp
        }
        val wasVisible = pill.visibility == View.VISIBLE
        pill.visibility = View.VISIBLE
        placePill(pill, view)
        if (!wasVisible) pill.reveal()
    }

    private fun refreshPill() {
        val view = ticker ?: return
        val pill = seekPill ?: return
        if (pill.visibility != View.VISIBLE) return
        placePill(pill, view)
    }

    /**
     * 站在这句歌词文字的右端，跟它一起上下走，绝不压在字上：
     * 一句被折成两行时贴“最后一行”的右端（那行右边才有空地）；右边连条子都塞不下，
     * 就落到整句下方的空白里，整体靠右，而不是盖在这句最宽的那行上。
     */
    private fun placePill(pill: LyricSeekPill, view: NowPlayingLyricsTickerView) {
        val density = resources.displayMetrics.density
        val out = FloatArray(4)
        if (pillSource < 0 || !view.getRowTailForSource(pillSource, out)) {
            hideSeekPill()
            return
        }
        val h = pill.height.toFloat()
        val w = pill.width.toFloat()
        val gap = 12f * density
        val edge = 6f * density
        val tailTop = view.top + view.translationY + out[0]
        val tailBottom = view.top + view.translationY + out[1]
        val blockBottom = view.top + view.translationY + out[3]
        val textRight = out[2]
        val maxLeft = (view.width - w - edge).coerceAtLeast(edge)
        val limitBottom = (view.top + view.height - h - 4f * density).coerceAtLeast(4f * density)
        val x: Float
        val y: Float
        if (textRight > 0f && textRight + gap <= maxLeft) {
            x = textRight + gap
            y = (tailTop + tailBottom) * .5f - h * .5f
        } else {
            x = maxLeft
            y = blockBottom + gap * .5f
        }
        pill.translationX = (view.left + x).coerceAtLeast(view.left + edge)
        pill.translationY = y.coerceIn(4f * density, limitBottom)
    }

    private fun hideSeekPill() {
        pillSource = -1
        seekPill?.let {
            if (it.visibility != View.GONE) it.animate().cancel()
            if (it.visibility != View.GONE) it.visibility = View.GONE
        }
    }

    private fun placeTicker() {
        val view = ticker ?: return
        val rect = bounds ?: return
        if (rect.size != 6) return
        val params = LayoutParams(rect[2].roundToInt().coerceAtLeast(1), rect[3].roundToInt().coerceAtLeast(1))
        params.leftMargin = rect[0].roundToInt()
        params.topMargin = rect[1].roundToInt()
        params.gravity = android.view.Gravity.LEFT or android.view.Gravity.TOP
        // 这份 bounds 是 Rust 每帧测量出来的浮点值，会带着零点几像素的抖动。以前这里按 double
        // 精确比较，只要有一位小数变了就算"动了"：于是每 250 ms 一次的轮询都会重新赋一次
        // layoutParams（整块重排）并重启弹簧动画。动画期间又对整块歌词做非 1.0 的缩放，字形每帧
        // 重新采样，看上去就是文字在原地抖。现在按「整数位置 + 0.5px 字号」判等。
        val lyricPx = Math.round(rect[4] * 2.0) / 2.0
        val targets = doubleArrayOf(params.leftMargin.toDouble(), params.topMargin.toDouble(),
            params.width.toDouble(), params.height.toDouble(), lyricPx)
        var changed = false
        for (i in 0..3) {
            if (Math.abs(targets[i] - railTarget[i]) > 0.001) changed = true
        }
        for (i in 0..3) {
            railTarget[i] = targets[i]
            if (!railInitialized || !rowsReady) { railMotion[i][0] = targets[i]; railMotion[i][1] = 0.0 }
        }
        // 字号绝不进弹簧：以前它是 railMotion[4]，字号一变（哪怕只有 0.5px）整块歌词就会被
        // scale 一次，字形每帧重新采样——低端机上就是"整块文字在原地抖"。字号交给
        // setMonetTextSize 直接重排版，这里只把弹簧的分子分母同时对齐，让 fontScale 恒为 1。
        railTarget[4] = targets[4]
        railMotion[4][0] = targets[4]
        railMotion[4][1] = 0.0
        railInitialized = true
        if (changed) view.layoutParams = params
        if (changed && rowsReady && !railAnimating) {
            railAnimating = true
            railFrameTime = 0L
            railClock.postFrameCallback(railFrame)
        }
        applyRailTransform()
        view.setMonetTextSize(rect[4], rect[5], viewport.landscape)
    }

    fun update(song: ArtworkOwner?, snapshot: PlaybackSnapshot, night: Boolean, style: String, options: MonetOptions, nebbia: NebbiaOptions, visible: Boolean, viewport: LyricsViewport) {
        this.viewport = viewport
        val changed = owner != song
        val styleChanged = this.style != style
        if (changed) {
            resetTicker()
            owner = song
            bounds = null
            posterStatus = 0
        }
        if (styleChanged) {
            val previousStyle = this.style
            if (visible && width > 0 && height > 0) {
                captureStyleTransition(previousStyle)
            }
            this.style = style
            if (style == "monet" && !rowsReady) {
                bounds = null
            }
        }
        if (dark != night) {
            dark = night
            ticker?.applyDarkMode(night)
        }
        val nextPlaying = snapshot.state == TransportState.PLAYING && !snapshot.loading
        // The lyric clock keeps interpolating while the output only buffers, so a starved stream
        // no longer freezes the lines between polls.
        val lyricPlaying = snapshot.state == TransportState.PLAYING
        val nextPosition = (snapshot.positionSeconds * 1000).roundToLong()
        // Two consecutive polls are ~250 ms apart, so ordinary playback always moves the clock by
        // about that much: comparing raw deltas treated *every* poll as a seek and re-snapped the
        // rail four times a second, which killed the scroll animator and left the lines stuck.
        // Project the last reading forward by the elapsed wall time instead, and only a real seek
        // (a tap on a line, a jump) breaks that expectation.
        val nowUptime = android.os.SystemClock.uptimeMillis()
        val projected = if (clockStampUptime == 0L) nextPosition else position + (nowUptime - clockStampUptime)
        val jumped = clockStampUptime != 0L && abs(nextPosition - projected) > SEEK_DRIFT_MS
        val snap = seekSnapPending || jumped
        if (snap) seekSnapPending = false
        clockStampUptime = nowUptime
        val clockChanged = position != nextPosition || lyricPlaying != playing || active != visible
        active = visible
        playing = nextPlaying
        position = nextPosition
        publish()
        if (style == "monet" && clockChanged && rowsReady && active) {
            if (snap) ticker?.snapToPosition(position, lyricPlaying)
            else ticker?.setPlaybackState(position, lyricPlaying)
        }
        val wantRainbow = style == "monet" && options.rainbowLyrics
        if (wantRainbow != rainbowLyrics) {
            rainbowLyrics = wantRainbow
            ticker?.setRainbowLyrics(wantRainbow)
        }
        poster.update(song, night, playing, style, options, nebbia, visible, viewport)
    }

    private fun publish() {
        val monetMode = style == "monet"
        val shown = monetMode && rowsReady && posterStatus == 1 && active
        ticker?.let { view ->
            if (tickerShown != shown) {
                tickerShown = shown
                view.animate().cancel()
                if (shown) {
                    view.setTickerEnabled(true)
                    view.setPlaybackState(position, playing, true)
                    view.alpha = 0f
                    view.visibility = View.VISIBLE
                    view.animate()
                        .alpha(1f)
                        .setDuration(180L)
                        .setInterpolator(android.view.animation.DecelerateInterpolator(1.4f))
                        .start()
                } else {
                    view.setTickerEnabled(false)
                    if (view.visibility == View.VISIBLE && active) {
                        view.animate()
                            .alpha(0f)
                            .setDuration(140L)
                            .setInterpolator(android.view.animation.AccelerateInterpolator(1.2f))
                            .withEndAction {
                                if (!tickerShown) view.visibility = View.INVISIBLE
                            }
                            .start()
                    } else {
                        view.alpha = 0f
                        view.visibility = View.INVISIBLE
                    }
                }
            }
        }
        report(when {
            !monetMode -> posterStatus
            posterStatus == 1 && rowsFailed -> 5
            posterStatus == 1 && !rowsReady -> 0
            else -> posterStatus
        })
    }

    private fun resetTicker() {
        hideSeekPill()
        rowGeneration++
        rowsReady = false
        rowsFailed = false
        tickerShown = false
        clockStampUptime = 0L
        poster.setTickerReady(false)
        ticker?.let { view ->
            view.animate().cancel()
            view.setOnRowsReadyListener(null)
            view.setOnLyricsErrorListener(null)
            view.setTickerEnabled(false)
            view.cancelPendingLyricsWork()
            view.alpha = 0f
            view.visibility = View.INVISIBLE
        }
    }

    fun retryLyrics() {
        resetTicker()
        posterStatus = 0
        publish()
        poster.retryLyrics()
    }

    private fun captureStyleTransition(outgoingStyle: String) {
        val snapW = (width / 2).coerceAtLeast(1)
        val snapH = (height / 2).coerceAtLeast(1)
        val bmp = try {
            poster.getBitmap(snapW, snapH)
        } catch (_: Exception) {
            null
        } ?: return
        if (outgoingStyle == "monet") {
            ticker?.takeIf { it.visibility == View.VISIBLE && it.alpha > 0.01f && it.width > 0 && it.height > 0 }?.let { view ->
                val canvas = Canvas(bmp)
                canvas.save()
                canvas.scale(snapW.toFloat() / width.toFloat(), snapH.toFloat() / height.toFloat())
                canvas.translate(view.left.toFloat() + view.translationX, view.top.toFloat() + view.translationY)
                view.draw(canvas)
                canvas.restore()
            }
        }
        transitionSnapshot.animate().cancel()
        val old = snapshotBitmap
        snapshotBitmap = bmp
        transitionSnapshot.setImageBitmap(bmp)
        old?.takeIf { !it.isRecycled }?.recycle()
        transitionSnapshot.bringToFront()
        transitionSnapshot.alpha = 1f
        transitionSnapshot.scaleX = 1f
        transitionSnapshot.scaleY = 1f
        transitionSnapshot.visibility = View.VISIBLE
        transitionSnapshot.animate()
            .alpha(0f)
            .scaleX(1.03f)
            .scaleY(1.03f)
            .setStartDelay(48L)
            .setDuration(360L)
            .setInterpolator(PathInterpolator(0.22f, 1f, 0.36f, 1f))
            .withEndAction {
                transitionSnapshot.visibility = View.GONE
                transitionSnapshot.setImageDrawable(null)
                snapshotBitmap?.takeIf { !it.isRecycled }?.recycle()
                snapshotBitmap = null
            }
            .start()
    }

    fun release() {
        transitionSnapshot.animate().cancel()
        transitionSnapshot.setImageDrawable(null)
        snapshotBitmap?.takeIf { !it.isRecycled }?.recycle()
        snapshotBitmap = null
        railClock.removeFrameCallback(railFrame)
        railAnimating = false
        resetTicker()
        ticker?.let(::removeView)
        ticker = null
        poster.release()
    }
}

/**
 * 点某句歌词后浮出来的小条：整首歌词的进度、这句的时间、一颗播放钮。
 * 点歌词只到这里为止——真正 seek 要按那颗播放钮，避免一点就跳到下一句。
 */
internal class LyricSeekPill(context: Context) : View(context) {
    var onPlay: ((Long) -> Unit)? = null
    private val density = resources.displayMetrics.density
    private var ink = 0xFFFFFFFF.toInt()
    private var seekMs = 0L
    private var tailMs = 1L
    private var pressed = false
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.RIGHT
        textSize = 13f * resources.displayMetrics.density
        typeface = android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL)
    }
    private val glyph = Path()

    private val pad get() = 1f * density
    private val dotRadius get() = 11.5f * density
    private val dotCx get() = width - 14f * density

    init {
        isClickable = true
        alpha = 1f
    }

    fun applyTheme(dark: Boolean) {
        // 深色模式就是纯白，浅色模式跟着字色走，都不加底框，要能融进背景。
        ink = if (dark) 0xFFFFFFFF.toInt() else 0xFF1C1917.toInt()
        invalidate()
    }

    fun configure(ms: Long, tail: Long) {
        seekMs = ms.coerceAtLeast(0L)
        tailMs = tail.coerceAtLeast(1L)
        invalidate()
    }

    fun reveal() {
        animate().cancel()
        alpha = 0f
        animate().alpha(1f).setDuration(150L).start()
    }

    private fun timeLabel(): String {
        val total = (seekMs / 1000L).toInt()
        return "${total / 60}:" + String.format("%02d", total % 60)
    }

    override fun onDraw(canvas: Canvas) {
        val h = height.toFloat()
        val cy = h * .5f
        val label = timeLabel()
        val labelWidth = textPaint.measureText(label)
        val lineLeft = pad
        val lineRight = (dotCx - dotRadius - 10f * density - labelWidth - 8f * density)
            .coerceAtLeast(lineLeft + 20f * density)

        fill.shader = null
        fill.style = Paint.Style.FILL
        // 整首的长度：一条素线
        fill.color = ink
        fill.alpha = 60
        canvas.drawRoundRect(lineLeft, cy - .7f * density, lineRight, cy + .7f * density,
            .7f * density, .7f * density, fill)
        // 这句走到哪：同一条线点亮，不加圆点
        val fraction = (seekMs.toFloat() / tailMs.toFloat()).coerceIn(0f, 1f)
        val dotX = lineLeft + (lineRight - lineLeft) * fraction
        fill.alpha = 235
        canvas.drawRoundRect(lineLeft, cy - .7f * density, dotX.coerceAtLeast(lineLeft + .5f * density),
            cy + .7f * density, .7f * density, .7f * density, fill)

        textPaint.color = ink
        textPaint.alpha = 205
        canvas.drawText(label, dotCx - dotRadius - 8f * density, cy + 4.6f * density, textPaint)

        // 播放钮：一圈细线，不填底
        stroke.color = ink
        stroke.alpha = 150
        stroke.strokeWidth = 1.3f * density
        canvas.drawCircle(dotCx, cy, dotRadius, stroke)
        glyph.reset()
        val t = 4.4f * density
        glyph.moveTo(dotCx - t * .68f, cy - t)
        glyph.lineTo(dotCx + t * .86f, cy)
        glyph.lineTo(dotCx - t * .68f, cy + t)
        glyph.close()
        fill.color = ink
        fill.alpha = 240
        canvas.drawPath(glyph, fill)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        val cx = dotCx
        val cy = height * .5f
        val reach = dotRadius + 8f * density
        val inside = kotlin.math.hypot(event.x - cx, event.y - cy) <= reach
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                if (!inside) return false
                pressed = true
                invalidate()
                return true
            }
            MotionEvent.ACTION_UP -> {
                val was = pressed
                pressed = false
                invalidate()
                if (was && inside) onPlay?.invoke(seekMs)
                return true
            }
            MotionEvent.ACTION_CANCEL -> {
                pressed = false
                invalidate()
                return true
            }
        }
        return false
    }
}
