package top.izuna.yuling

import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import top.izuna.yuling.bridge.FoliaBridge

/**
 * 屿灵智能过渡：把「窗口多长」下发给音频线程，增益本身由 Rust 的 AAudio 回调逐帧算。
 *
 * 之前那版在 Kotlin 里每 70ms 取一次快照再调 setVolume，问题有两个：一是走了会写进
 * 设置的音量接口，等于每 70ms 落一次盘；二是跨线程往返让淡出变成一格一格的跳变，
 * 听起来既不像过渡，也把音量设置改坏了。现在增益在音频线程里贴着播放时钟走，
 * 淡到 0 的那一帧正好是这首歌的最后一帧，切歌后 1.4 秒抬回原样。
 *
 * 这里只负责一件事：设置变了就把毫秒数推下去。
 */
internal class PlaybackTransition(
    private val bridge: FoliaBridge,
    private val settings: DisplaySettings,
    private val scope: CoroutineScope,
) {
    private var job: Job? = null
    private var applied = -1

    fun start() {
        if (job != null) return
        job = scope.launch(Dispatchers.Default) {
            while (isActive) {
                push()
                delay(POLL_MS)
            }
        }
    }

    fun stop() {
        job?.cancel()
        job = null
    }

    private fun push() {
        val milliseconds = if (settings.transitionEnabled) {
            settings.transitionSeconds.coerceIn(3, 12) * 1000
        } else {
            0
        }
        if (milliseconds == applied) return
        applied = milliseconds
        try {
            bridge.setCrossfade(milliseconds.toUInt())
        } catch (e: Exception) {
            Log.e(TAG, "setCrossfade failed", e)
        }
    }

    private companion object {
        const val TAG = "PlaybackTransition"
        /** 设置改了最多半秒生效；读两个内存状态，代价可以忽略。 */
        const val POLL_MS = 400L
    }
}
