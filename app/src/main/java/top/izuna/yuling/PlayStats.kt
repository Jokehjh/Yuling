// Listening statistics: counted seconds, listen count, the artist played most and the last seven days.
package top.izuna.yuling

import android.content.Context
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

object PlayStats {
    private const val PREFS = "yuling.playstats"
    private const val KEY_TOTAL = "total_seconds"
    private const val KEY_LISTENS = "listens"
    private const val KEY_DAY = "today_day"
    private const val KEY_TODAY = "today_seconds"
    private const val KEY_ARTISTS = "artists"
    private const val KEY_DAYS = "days"
    private const val KEEP_DAYS = 30

    data class Summary(
        val listens: Int,
        val totalSeconds: Long,
        val todaySeconds: Long,
        val weekSeconds: Long,
        val days: List<Long>,
        val topArtist: String,
        val topArtistListens: Int,
    )

    private fun day(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    /** Oldest first, the final entry is today. */
    private fun window(count: Int): List<String> {
        val format = SimpleDateFormat("yyyy-MM-dd", Locale.US)
        val calendar = Calendar.getInstance()
        calendar.add(Calendar.DAY_OF_YEAR, -(count - 1))
        return (0 until count).map { index ->
            if (index > 0) calendar.add(Calendar.DAY_OF_YEAR, 1)
            format.format(calendar.time)
        }
    }

    private fun readDays(store: android.content.SharedPreferences): JSONObject =
        runCatching { JSONObject(store.getString(KEY_DAYS, "{}") ?: "{}") }.getOrDefault(JSONObject())

    fun summary(context: Context): Summary {
        val store = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val todaySeconds = if (store.getString(KEY_DAY, "") == day()) store.getLong(KEY_TODAY, 0L) else 0L
        val artists = runCatching { JSONObject(store.getString(KEY_ARTISTS, "{}") ?: "{}") }.getOrDefault(JSONObject())
        var best = ""
        var bestCount = 0
        artists.keys().forEach { name ->
            val count = artists.optInt(name, 0)
            if (count > bestCount) {
                best = name
                bestCount = count
            }
        }
        val days = window(7).map { key -> readDays(store).optLong(key, 0L) }
        return Summary(
            listens = store.getInt(KEY_LISTENS, 0),
            totalSeconds = store.getLong(KEY_TOTAL, 0L),
            todaySeconds = todaySeconds,
            weekSeconds = days.sum(),
            days = days,
            topArtist = best,
            topArtistListens = bestCount,
        )
    }

    /** Seconds collected since the last flush; writing one preference row per tick caused jank. */
    private var pending = 0.0
    private const val FLUSH_SECONDS = 5.0

    @Synchronized
    fun addSeconds(context: Context, seconds: Double) {
        if (seconds <= 0.0) return
        pending += seconds
        if (pending < FLUSH_SECONDS) return
        flush(context, pending)
        pending = 0.0
    }

    @Synchronized
    private fun flush(context: Context, seconds: Double) {
        val store = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val edit = store.edit()
        val day = day()
        val sameDay = store.getString(KEY_DAY, "") == day
        val counted = seconds.toLong()
        edit.putString(KEY_DAY, day)
            .putLong(KEY_TODAY, (if (sameDay) store.getLong(KEY_TODAY, 0L) else 0L) + counted)
            .putLong(KEY_TOTAL, store.getLong(KEY_TOTAL, 0L) + counted)
        if (counted > 0) {
            val days = readDays(store)
            days.put(day, days.optLong(day, 0L) + counted)
            val cutoff = window(KEEP_DAYS + 1).first()
            val stale: List<String> = days.keys().asSequence().filter { it.compareTo(cutoff) < 0 }.toList()
            stale.forEach { days.remove(it) }
            edit.putString(KEY_DAYS, days.toString())
        }
        edit.apply()
    }

    fun addListen(context: Context, artist: String) {
        val store = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val artists = runCatching { JSONObject(store.getString(KEY_ARTISTS, "{}") ?: "{}") }.getOrDefault(JSONObject())
        val name = artist.trim().ifBlank { "未知歌手" }
        artists.put(name, artists.optInt(name, 0) + 1)
        store.edit()
            .putInt(KEY_LISTENS, store.getInt(KEY_LISTENS, 0) + 1)
            .putString(KEY_ARTISTS, artists.toString())
            .apply()
    }

    @Synchronized
    fun clear(context: Context) {
        pending = 0.0
        context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply()
    }

    fun duration(seconds: Long): String {
        val hours = seconds / 3600
        val minutes = (seconds % 3600) / 60
        return when {
            hours > 0 -> "${hours} 小时 ${minutes} 分"
            minutes > 0 -> "${minutes} 分钟"
            else -> "${seconds} 秒"
        }
    }

    /** Big value, its unit and the remainder, so the hero card can size them differently. */
    fun hero(seconds: Long): Triple<String, String, String?> {
        val hours = seconds / 3600
        val minutes = (seconds % 3600) / 60
        return when {
            hours > 0 -> Triple("$hours", "小时", "${minutes} 分")
            minutes > 0 -> Triple("$minutes", "分钟", "${seconds % 60} 秒")
            else -> Triple("${seconds % 60}", "秒", null)
        }
    }
}
