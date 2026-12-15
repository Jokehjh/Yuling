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
    private var lastOptions: CandyOptions? = null
    private var lastActive: Boolean? = null
    private var songOwner: ArtworkOwner? = null
    private var songJob: Job? = null
    private var lastClockAt = 0L
    private var lastStatus = -1
    private var clockStampUptime = 0L
    private var clockPosition = 0L
    private var pingAttempts = 0
    private var renderedOnce = false
    private val lyricCache = object : LinkedHashMap<String, List<MonetTickerLine>>(8, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, List<MonetTickerLine>>?) = size > 6
    }

    /** 页面把状态与错误回抛给 Compose，界面文案仍由原生的那套提示负责。 */
    private val nativeBridge = CandyJsBridge(
        status = { code ->
            if (!released) {
                if (code == 1) renderedOnce = true
                if (code != lastStatus) {
                    lastStatus = code
                    onStatus(code)
                }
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
        // 页面迟迟不握手（WebView 坏了、资源没读到）也要给个结论，不能一直转圈。
        main.postDelayed({
            if (!released && !pageReady) {
                onFailure("页面未就绪")
                if (lastStatus != 3) { lastStatus = 3; onStatus(3) }
            }
        }, PAGE_READY_TIMEOUT_MS)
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
            val previous = songOwner
            songOwner = owner
            songJob?.cancel()
            pendingSong = null
            clockStampUptime = 0L
            // 先冻住上一帧：新歌词没到之前不空窗、也不让旧歌继续往前走。
            if (previous != null && owner != null && renderedOnce && pageReady) push(HOLD)
            if (owner == null) onStatus(2) else loadLines(owner, snapshot)
        }
        if (options != lastOptions) {
            lastOptions = options
            if (pageReady) push(optionsJson(options))
        }
        if (active != lastActive) {
            lastActive = active
            if (pageReady) push(if (active) ACTIVE_ON else ACTIVE_OFF)
            if (active) lastClockAt = 0L
        }
        if (active) pushClock(snapshot)
    }

    private fun pushClock(snapshot: PlaybackSnapshot) {
        val now = android.os.SystemClock.uptimeMillis()
        if (now - lastClockAt < CLOCK_PUSH_MS) return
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

    /**
     * 词级时间来自当前曲目的歌词，而歌词是异步落的：先请一次，再按 [POLL_DELAYS] 轮询。
     * 轮询只认「歌词确实属于这首曲子」（曲目 id 对上），否则切歌瞬间会读到上一首的词。
     */
    private fun loadLines(owner: ArtworkOwner, snapshot: PlaybackSnapshot) {
        val key = cacheKey(owner)
        val cached = synchronized(lyricCache) { lyricCache[key] }
        if (cached != null) {
            publishSong(owner, snapshot, cached)
            return
        }
        if (!renderedOnce) onStatus(0)
        songJob = scope.launch {
            withContext(Dispatchers.IO) {
                runCatching { if (owner.song.isNotBlank()) bridge.selectMonet(owner.id, owner.provider, owner.song) }
            }
            var lines: List<MonetTickerLine> = emptyList()
            for (delayMs in POLL_DELAYS) {
                val ready = withContext(Dispatchers.IO) {
                    val id = runCatching { bridge.currentLyricsTrackId() }.getOrNull()
                    // id 对不上 = 歌词还停在上一首，读它是错的
                    if (id == null || id != owner.id) null
                    else runCatching { bridge.currentLyricsLines() }.getOrDefault(emptyList())
                }
                if (!ready.isNullOrEmpty()) { lines = ready; break }
                delay(delayMs)
            }
            if (released || songOwner != owner) return@launch
            if (lines.isNotEmpty()) synchronized(lyricCache) { lyricCache[key] = lines }
            publishSong(owner, snapshot, lines)
        }
    }

    private fun cacheKey(owner: ArtworkOwner) =
        "${songKey(owner)}|${owner.localFile}"

    private fun songKey(owner: ArtworkOwner) = "${owner.id}|${owner.provider}|${owner.song}"

    private fun publishSong(owner: ArtworkOwner, snapshot: PlaybackSnapshot, lines: List<MonetTickerLine>) {
        val pos = (snapshot.positionSeconds * 1000.0).takeIf { it.isFinite() }?.roundToLong() ?: 0L
        val key = songKey(owner)
        val payload = songJson(owner, snapshot, lines, pos.coerceAtLeast(0L))
        if (payload == null) {
            pendingSong = null
            // 明确让引擎清场，别让上一首的词继续挂在屏幕上。
            push(JSONObject().apply {
                put("k", "song")
                put("key", key)
                put("title", snapshot.title)
                put("artist", snapshot.artist)
                put("dur", 0L)
                put("pos", pos)
                put("lines", JSONArray())
            }.toString())
            onStatus(2)
            return
        }
        pendingSong = payload
        push(payload)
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
            if (text.isBlank()) continue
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
        root.put("key", songKey(owner))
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
        val HOLD = "{\"k\":\"hold\"}"
        const val ACTIVE_ON = "{\"k\":\"active\",\"on\":true}"
        const val ACTIVE_OFF = "{\"k\":\"active\",\"on\":false}"
        const val PAGE_READY_TIMEOUT_MS = 10_000L
        const val ASSET_HOST = "candy.local"
        const val PAGE_URL = "https://candy.local/candy-host.html"
        const val CLOCK_PUSH_MS = 160L
        const val SEEK_DRIFT_MS = 700L
        val POLL_DELAYS = longArrayOf(
            90L, 90L, 110L, 130L, 150L, 180L, 200L, 240L, 280L, 320L, 380L, 450L, 520L, 620L, 750L,
        )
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
