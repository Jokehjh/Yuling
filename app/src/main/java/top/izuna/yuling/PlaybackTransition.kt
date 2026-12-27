package top.izuna.yuling

import android.util.Log
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import top.izuna.yuling.bridge.FoliaBridge
import top.izuna.yuling.bridge.PlaybackSnapshot
import top.izuna.yuling.bridge.TransportState
import kotlin.math.pow

/**
 * 幻湖智能过渡。
 *
 * 一首歌快放完时提前开始收，把输出增益从 1 线性压到 0；切到下一首的那一刻增益是 0，
 * 再在两秒内抬回 1。这样接缝处没有空档（增益到 0 的那一帧就是下一首的第一帧），
 * 听感是「上一首散掉、下一首浮上来」，而不是硬切。
 *
 * 增益走的是播放器内部输出增益（[FoliaBridge.setVolume]），不是系统音量：
 * 淡出时音量条不会跟着滑，蓝牙的绝对音量也不会被改写。
 *
 * 真正的双流重叠（两首歌同时出声）需要引擎里再开一路解码器并混音，这里先按单流的
 * 交叉淡入淡出做，接缝能量最低点只有一帧，实际听不出断口。
 */
internal class PlaybackTransition(
    private val bridge: FoliaBridge,
    private val settings: DisplaySettings,
    private val scope: CoroutineScope,
) {
    private var job: Job? = null
    /** 过渡增益，1 = 原样输出。 */
    @Volatile private var gain = 1f
    /** 用户自己的音量（MediaSession 音量），过渡增益乘在它上面。 */
    @Volatile private var userVolume = 1f
    private var lastTrack = Long.MIN_VALUE
    private var lastIndex = Int.MIN_VALUE
    private var applied = -1f

    /** MediaSession 侧报给系统的音量：永远是用户音量，不带过渡增益，避免音量条跟着跳。 */
    val reportedVolume: Float get() = userVolume

    fun start() {
        if (job != null) return
        job = scope.launch(Dispatchers.Default) {
            while (isActive) {
                delay(TICK_MS)
                try {
                    step(bridge.status())
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    Log.e(TAG, "transition tick failed", e)
                }
            }
        }
    }

    fun stop() {
        job?.cancel()
        job = null
    }

    /** 用户改了音量：记住它，实际下发的是「用户音量 × 过渡增益」。 */
    fun setUserVolume(volume: Float) {
        userVolume = volume.coerceIn(0f, 1f)
        push(force = true)
    }

    private fun step(snapshot: PlaybackSnapshot) {
        val duration = snapshot.durationSeconds
        val remain = (duration - snapshot.positionSeconds).coerceAtLeast(0.0)
        val playing = snapshot.state == TransportState.PLAYING
        val switched = snapshot.trackId != lastTrack || snapshot.queueIndex != lastIndex
        if (switched) {
            lastTrack = snapshot.trackId
            lastIndex = snapshot.queueIndex
        }

        val wanted = if (!settings.transitionEnabled || !playing || duration <= 0.8 || switched) 1f else {
            // Automix 把窗口收窄，尾段衰减更快，听感更接近「自动接上」而不是固定时长淡出。
            val window = settings.transitionSeconds.toFloat() * if (settings.transitionMode == 1) .62f else 1f
            val linear = (remain / window).coerceIn(0.0, 1.0).toFloat()
            if (settings.transitionMode == 1) linear.pow(.62f) else linear
        }

        gain = when {
            // 往下走：直接贴着时间轴，70ms 一档就是 1.4%，听不出台阶
            wanted < gain -> wanted
            // 往上走：两秒多点抬满，避免「忽然响了」
            else -> (gain + RISE_STEP).coerceAtMost(wanted)
        }
        push(force = false)
    }

    private fun push(force: Boolean) {
        val target = (userVolume * gain).coerceIn(0f, 1f)
        if (!force && kotlin.math.abs(target - applied) < .004f) return
        applied = target
        try {
            bridge.setVolume(target)
        } catch (e: Exception) {
            Log.e(TAG, "setVolume failed", e)
        }
    }

    private companion object {
        const val TAG = "PlaybackTransition"
        /** 70ms 一档：5 秒淡出约 71 档，肉耳听不出跳变，FFI 频率也不高。 */
        const val TICK_MS = 70L
        /** 每档抬多少：1/0.05 ≈ 20 档 ≈ 1.4 秒抬满。 */
        const val RISE_STEP = .05f
    }
}
