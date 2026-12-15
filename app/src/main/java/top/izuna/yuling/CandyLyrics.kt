package top.izuna.yuling

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import top.izuna.yuling.bridge.FoliaBridge
import top.izuna.yuling.bridge.MonetTickerLine
import top.izuna.yuling.bridge.PlaybackSnapshot
import top.izuna.yuling.bridge.TransportState
import java.io.ByteArrayInputStream
import java.io.IOException
import kotlin.math.max
import kotlin.math.roundToLong

/** 「糖果派对」的可调项，键名与糖果引擎的 Zilux2 设置一一对应。 */
internal data class CandyOptions(
    val flightSpeed: Float = 0.8f,
    val depth: Float = 1f,
    val spring: Float = 1f,
    val beat: Float = 1f,
    val transparent: Boolean = false,
    val renderScale: Float = 0.85f,
)

/**
 * 糖果飞行的 WebView 宿主。歌词与时钟都由这里推下去，引擎自己按 rAF 插值，
 * 所以每帧不需要跨 JNI；页面只认 [CandyHost.apply] 一个入口。
 */
@SuppressLint("SetJavaScriptEnabled")
internal class CandyLyricsView(context: Context, private val bridge: FoliaBridge) : FrameLayout(context) {

    var onStatus: (Int) -> Unit = {}
    var onFailure: (String) -> Unit = {}

    private val main = Handler(Looper.getMainLooper())
    private val scope = CoroutineScope(Dispatchers.Main.immediate + SupervisorJob())
    private val web: WebView = WebView(context)
    private var pageReady = false
    private var released = false
    private var pendingSong: String? = null
    private var sentOptions: CandyOptions? = null
    private var sentActive: Boolean? = null
    private var lastOptions: CandyOptions? = null
    private var lastActive: Boolean? = null
    private var songOwner: ArtworkOwner? = null
    private var songJob: Job? = null
    private var lastClockAt = 0L
    private var lastStatus = -1
    private var clockStampUptime = 0L
    private var clockPosition = 0L
    private var pingAttempts = 0

    /** 页面把状态与错误回抛给 Compose，界面文案仍由原生的那套提示负责。 */
    private val nativeBridge = CandyJsBridge(
        status = { code ->
            if (!released && code != lastStatus) {
                lastStatus = code
                onStatus(code)
            }
        },
        failure = { message ->
            if (!released) {
                onFailure(message)
                if (lastStatus != 3) { lastStatus = 3; onStatus(3) }
            }
        },
        pageReady = {
            if (!released && !pageReady) {
                pageReady = true
                pendingSong?.let(::push)
                lastOptions?.let { push(optionsJson(it)) }
                lastActive?.let { push(if (it) ACTIVE_ON else ACTIVE_OFF) }
                sentOptions = lastOptions
                sentActive = lastActive
            }
        },
    )

    init {
        setBackgroundColor(Color.TRANSPARENT)
        web.setBackgroundColor(Color.TRANSPARENT)
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.isVerticalScrollBarEnabled = false
        web.isHorizontalScrollBarEnabled = false
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_NO_CACHE
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            textZoom = 100
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest,
            ): WebResourceResponse? = assetResponse(request)

            override fun onPageFinished(view: WebView, url: String?) {
                pingAttempts = 0
                pingPage()
            }
        }
        web.addJavascriptInterface(nativeBridge, "CandyNative")
        addView(web, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        web.loadUrl(PAGE_URL)
    }

    private fun pingPage() {
        if (released || pageReady) return
        if (pingAttempts++ > 80) return
        web.evaluateJavascript("window.CandyHost&&window.CandyHost.ping?window.CandyHost.ping():0", null)
        main.postDelayed({ pingPage() }, 120)
    }

    private fun assetResponse(request: WebResourceRequest): WebResourceResponse? {
        val url = request.url ?: return null
        if (!url.host.equals(ASSET_HOST, ignoreCase = true)) return null
        val path = url.path.orEmpty().trimStart('/')
        if (path.isEmpty() || path.contains("..")) return null
        return try {
            val bytes = context.assets.open("candy/$path").use { it.readBytes() }
            WebResourceResponse(
                mimeOf(path), "UTF-8", 200, "OK",
                mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(bytes),
            )
        } catch (error: IOException) {
            WebResourceResponse(
                "text/plain", "UTF-8", 404, "Not Found",
                emptyMap(), ByteArrayInputStream(ByteArray(0)),
            )
        }
    }

    private fun mimeOf(path: String): String = when {
        path.endsWith(".html") -> "text/html"
        path.endsWith(".mjs") || path.endsWith(".js") -> "text/javascript"
        path.endsWith(".json") -> "application/json"
        path.endsWith(".css") -> "text/css"
        path.endsWith(".bin") || path.endsWith(".gz") -> "application/octet-stream"
        else -> "application/octet-stream"
    }

    private fun push(payload: String) {
        if (released || !pageReady) return
        val quoted = JSONObject.quote(payload)
        web.evaluateJavascript("window.CandyHost&&window.CandyHost.apply($quoted)", null)
    }

    fun update(owner: ArtworkOwner?, snapshot: PlaybackSnapshot, options: CandyOptions, active: Boolean) {
        if (released) return
        if (owner != songOwner) {
            songOwner = owner
            songJob?.cancel()
            pendingSong = null
            clockStampUptime = 0L
            if (owner == null) {
                onStatus(2)
            } else {
                loadLines(owner, snapshot)
            }
        }
        if (options != lastOptions) {
            lastOptions = options
            if (pageReady) { sentOptions = options; push(optionsJson(options)) }
        }
        if (active != lastActive) {
            lastActive = active
            if (pageReady) { sentActive = active; push(if (active) ACTIVE_ON else ACTIVE_OFF) }
            if (active && pendingSong == null && owner != null && !pageReady) pingPage()
        }
        if (active) pushClock(snapshot, options, force = false)
    }

    private fun pushClock(snapshot: PlaybackSnapshot, options: CandyOptions, force: Boolean) {
        val now = android.os.SystemClock.uptimeMillis()
        if (!force && now - lastClockAt < CLOCK_PUSH_MS) return
        lastClockAt = now
        val raw = (snapshot.positionSeconds * 1000.0).takeIf { it.isFinite() }?.roundToLong() ?: 0L
        val playing = snapshot.state == TransportState.PLAYING
        // 两次快照约相隔 250ms：播放时按墙钟把上一读推进，暂停时只认快照，真正的跳转才重新锚定。
        val projected = if (playing && clockStampUptime != 0L) clockPosition + (now - clockStampUptime) else raw
        val jumped = playing && clockStampUptime != 0L && kotlin.math.abs(raw - projected) > SEEK_DRIFT_MS
        val position = when {
            jumped -> raw
            playing -> max(raw, projected)
            else -> raw
        }
        clockStampUptime = now
        clockPosition = position
        push(JSONObject().apply {
            put("k", "clock")
            put("pos", position.coerceAtLeast(0L))
            put("playing", playing)
        }.toString())
    }

    private fun optionsJson(options: CandyOptions): String = JSONObject().apply {
        put("k", "opt")
        put("flightSpeed", options.flightSpeed.toDouble())
        put("depth", options.depth.toDouble())
        put("spring", options.spring.toDouble())
        put("beat", options.beat.toDouble())
        put("transparent", options.transparent)
        put("scale", options.renderScale.toDouble())
    }.toString()

    /** 词级时间来自当前曲目的歌词；歌词是异步落的，所以先请一次再轮询。 */
    private fun loadLines(owner: ArtworkOwner, snapshot: PlaybackSnapshot) {
        onStatus(0)
        songJob = scope.launch {
            withContext(Dispatchers.IO) {
                runCatching { if (owner.song.isNotBlank()) bridge.selectMonet(owner.id, owner.provider, owner.song) }
            }
            var lines: List<MonetTickerLine> = emptyList()
            for (attempt in 0 until LINE_POLLS) {
                lines = withContext(Dispatchers.IO) {
                    runCatching { bridge.currentLyricsLines() }.getOrDefault(emptyList())
                }
                if (lines.any { it.text.isNotBlank() && it.wordTimes.isNotEmpty() }) break
                delay(LINE_POLL_MS)
            }
            if (released || songOwner != owner) return@launch
            val pos = (snapshot.positionSeconds * 1000.0).takeIf { it.isFinite() }?.roundToLong() ?: 0L
            val payload = songJson(owner, snapshot, lines, pos.coerceAtLeast(0L))
            if (payload == null) {
                pendingSong = null
                onStatus(2)
            } else {
                pendingSong = payload
                push(payload)
            }
        }
    }

    private fun songJson(
        owner: ArtworkOwner,
        snapshot: PlaybackSnapshot,
        lines: List<MonetTickerLine>,
        positionMs: Long,
    ): String? {
        val root = JSONObject()
        val payload = JSONArray()
        for (line in lines) {
            val text = line.text
            if (text.isBlank() || line.wordTimes.isEmpty()) continue
            val codePoints = text.codePoints().toArray()
            if (codePoints.isEmpty()) continue
            val startMs = line.startMs
            val endMs = max(startMs + 300L, line.endMs)
            val words = JSONArray()
            var cursor = 0
            for (index in line.wordTimes.indices) {
                val wordEnd = line.wordEnds.getOrNull(index) ?: continue
                if (wordEnd <= cursor || wordEnd > codePoints.size) {
                    cursor = wordEnd.coerceIn(0, codePoints.size)
                    continue
                }
                val word = String(codePoints, cursor, wordEnd - cursor)
                cursor = wordEnd
                if (word.isBlank()) continue
                val wordStart = line.wordTimes[index].coerceIn(startMs, endMs)
                val next = line.wordTimes.getOrNull(index + 1) ?: endMs
                words.put(JSONObject().apply {
                    put("s", word)
                    put("a", wordStart)
                    put("b", max(wordStart + 60L, next.coerceAtMost(endMs)))
                })
            }
            if (words.length() == 0) {
                words.put(JSONObject().apply {
                    put("s", text)
                    put("a", startMs)
                    put("b", endMs)
                })
            }
            payload.put(JSONObject().apply {
                put("t", startMs)
                put("e", endMs)
                put("s", text)
                line.translation?.takeIf { it.isNotBlank() }?.let { put("tr", it) }
                put("w", words)
            })
        }
        if (payload.length() == 0) return null
        val duration = snapshot.durationSeconds
        root.put("k", "song")
        root.put("key", "${owner.id}|${owner.provider}|${owner.song}")
        root.put("title", snapshot.title)
        root.put("artist", snapshot.artist)
        root.put("dur", if (duration.isFinite() && duration > 0) (duration * 1000).roundToLong() else 0L)
        root.put("pos", positionMs)
        root.put("lines", payload)
        return root.toString()
    }

    fun release() {
        if (released) return
        released = true
        songJob?.cancel()
        scope.cancel()
        main.removeCallbacksAndMessages(null)
        (web.parent as? FrameLayout)?.removeView(web)
        runCatching {
            web.stopLoading()
            web.loadUrl("about:blank")
            web.clearHistory()
            web.removeJavascriptInterface("CandyNative")
            web.destroy()
        }
    }

    private companion object {
        const val ACTIVE_ON = "{\"k\":\"active\",\"on\":true}"
        const val ACTIVE_OFF = "{\"k\":\"active\",\"on\":false}"
        const val ASSET_HOST = "candy.local"
        const val PAGE_URL = "https://candy.local/candy-host.html"
        const val CLOCK_PUSH_MS = 160L
        const val SEEK_DRIFT_MS = 700L
        const val LINE_POLL_MS = 400L
        const val LINE_POLLS = 15
    }
}

@Composable
internal fun CandyLyrics(
    bridge: FoliaBridge,
    playback: PlaybackSnapshot,
    options: CandyOptions,
    active: Boolean,
    modifier: Modifier = Modifier,
    onStatus: (Int) -> Unit = {},
    onFailure: (String) -> Unit = {},
) {
    var view by remember { mutableStateOf<CandyLyricsView?>(null) }
    AndroidView(
        factory = { context ->
            CandyLyricsView(context, bridge).also { created ->
                created.onStatus = onStatus
                created.onFailure = onFailure
                view = created
            }
        },
        modifier = modifier,
        onRelease = { created ->
            created.onStatus = {}
            created.onFailure = {}
            created.release()
            if (view === created) view = null
        },
        update = { created ->
            created.onStatus = onStatus
            created.onFailure = onFailure
            created.update(playback.artSource()?.owner, playback, options, active)
        },
    )
    DisposableEffect(Unit) {
        onDispose { view?.release(); view = null }
    }
}


/**
 * WebView 的 JS 桥。必须是 public 顶层类 + public 方法：注入对象的类不可见时，
 * WebView 用反射调用 @JavascriptInterface 会拿不到访问权限。回调统一回主线程。
 */
class CandyJsBridge(
    private val status: (Int) -> Unit,
    private val failure: (String) -> Unit,
    private val pageReady: () -> Unit,
) {
    private val main = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun onStatus(code: Int) {
        main.post { status(code) }
    }

    @JavascriptInterface
    fun onError(message: String) {
        main.post { failure(message.take(200)) }
    }

    @JavascriptInterface
    fun onPing(state: String) {
        main.post { pageReady() }
    }
}
