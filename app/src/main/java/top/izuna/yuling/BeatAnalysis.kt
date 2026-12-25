package top.izuna.yuling

import android.content.Context
import android.os.SystemClock
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.exp

/**
 * 离线节拍分析。
 *
 * 播放路径上不做任何计算：首次听一首歌时后台把拍点算进缓存，之后只查表。
 * 分析只在**暂停或空闲**时发起（由界面调用），播放中一律不跑，避免和音频线程抢 CPU。
 */
object BeatAnalysis {
    private external fun nativeAnalyze(path: String, output: String): Int
    private external fun nativeCancel()

    /** 缓存格式与 `folia-bridge/src/beat.rs` 的 write 一致：小端裸数组。 */
    class BeatMap(
        val fps: Float,
        val bpm: Float,
        val onsets: FloatArray,
        val strengths: FloatArray,
        val energy: FloatArray,
    ) {
        /**
         * `position` 秒处的击打脉冲 0–1，按指数衰减。
         * 没有拍点（未分析或纯人声）时返回 0，调用方应当退回原始能量。
         */
        fun pulse(position: Double, decay: Double = 0.16): Float {
            if (onsets.isEmpty()) return 0f
            var low = 0
            var high = onsets.size - 1
            while (low <= high) {
                val mid = (low + high) ushr 1
                if (onsets[mid] <= position) low = mid + 1 else high = mid - 1
            }
            var best = 0f
            for (index in maxOf(0, high - 1)..minOf(onsets.size - 1, high + 1)) {
                val age = position - onsets[index]
                if (age < 0.0 || age > 0.5) continue
                val shape = exp(-age / decay).toFloat()
                best = maxOf(best, strengths[index] * shape)
            }
            return best.coerceIn(0f, 1f)
        }
    }

    private val worker = Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "yuling-beat").apply { priority = Thread.MIN_PRIORITY }
    }
    private val busy = AtomicBoolean(false)
    private var pending: String? = null

    @Volatile private var loadedKey: String = ""
    @Volatile private var loaded: BeatMap? = null

    /** 同步读缓存，命中就返回；没有就返回 null（调用方退回实时能量）。 */
    fun cached(context: Context, path: String): BeatMap? {
        if (path.isBlank()) return null
        val key = keyOf(path)
        if (key == loadedKey) return loaded
        val map = read(File(dir(context), "$key.bin"))
        loadedKey = key
        loaded = map
        return map
    }

    /** 排队分析一首歌。已经有缓存、或者同一首正在算，都会直接返回。 */
    fun request(context: Context, path: String) {
        if (path.isBlank()) return
        if (File(dir(context), "${keyOf(path)}.bin").length() > 16L) return
        synchronized(this) {
            pending = path
            if (busy.get()) return
        }
        if (!busy.compareAndSet(false, true)) return
        val app = context.applicationContext
        worker.execute {
            while (true) {
                val job = synchronized(this) { pending.also { pending = null } } ?: break
                if (File(dir(app), "${keyOf(job)}.bin").length() > 16L) continue
                val temporary = File(dir(app), "${keyOf(job)}.bin.tmp")
                val done = runCatching { nativeAnalyze(job, temporary.absolutePath) == 0 }
                    .getOrDefault(false)
                if (done && temporary.length() > 36L) {
                    temporary.renameTo(File(dir(app), "${keyOf(job)}.bin"))
                } else {
                    temporary.delete()
                }
            }
            busy.set(false)
        }
    }

    /** 切歌 / 离开可视化时叫停正在跑的分析。 */
    fun cancel() {
        synchronized(this) { pending = null }
        runCatching { nativeCancel() }
    }

    private fun dir(context: Context): File =
        File(context.cacheDir, "beats").apply { mkdirs() }

    /** 路径 + 体积 + 修改时间：换了文件或重新下载都会自然失效。 */
    private fun keyOf(path: String): String {
        val file = File(path)
        val stamp = "${file.absolutePath}:${file.length()}:${file.lastModified()}"
        val digest = MessageDigest.getInstance("SHA-256").digest(stamp.toByteArray())
        return digest.take(16).joinToString("") { "%02x".format(it.toInt() and 0xff) }
    }

    private fun read(file: File): BeatMap? {
        if (file.length() < 36L) return null
        return runCatching {
            val buffer = ByteBuffer.wrap(file.readBytes()).order(ByteOrder.LITTLE_ENDIAN)
            val magic = ByteArray(4).also { buffer.get(it) }
            if (!magic.contentEquals(byteArrayOf('Y'.code.toByte(), 'L'.code.toByte(), 'B'.code.toByte(), '1'.code.toByte()))) {
                return null
            }
            val fps = buffer.float
            val bpm = buffer.float
            val onsetCount = buffer.int
            val energyCount = buffer.int
            if (onsetCount < 0 || energyCount < 0) return null
            if (buffer.remaining() < onsetCount * 8 + energyCount * 4) return null
            val onsets = FloatArray(onsetCount) { buffer.float }
            val strengths = FloatArray(onsetCount) { buffer.float }
            val energy = FloatArray(energyCount) { buffer.float }
            BeatMap(fps, bpm, onsets, strengths, energy)
        }.getOrNull()
    }

    /** 供可视化推算播放位置用：播放中线性推进，不额外查时钟。 */
    fun positionAt(anchor: Double, anchorMs: Long): Double =
        anchor + (SystemClock.uptimeMillis() - anchorMs) / 1000.0
}
