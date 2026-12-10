// Listening statistics: counted seconds, listen count, and the artist played most.
package top.izuna.yuling

import android.content.Context
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object PlayStats {
    private const val PREFS = "yuling.playstats"
    private const val KEY_TOTAL = "total_seconds"
    private const val KEY_LISTENS = "listens"
    private const val KEY_DAY = "today_day"
    private const val KEY_TODAY = "today_seconds"
    private const val KEY_ARTISTS = "artists"

    data class Summary(
        val listens: Int,
        val totalSeconds: Long,
        val todaySeconds: Long,
        val topArtist: String,
        val topArtistListens: Int,
    )

    private fun day(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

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
        return Summary(
            listens = store.getInt(KEY_LISTENS, 0),
            totalSeconds = store.getLong(KEY_TOTAL, 0L),
            todaySeconds = todaySeconds,
            topArtist = best,
            topArtistListens = bestCount,
        )
    }

    fun addSeconds(context: Context, seconds: Double) {
        if (seconds <= 0.0) return
        val store = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val edit = store.edit()
        val day = day()
        val sameDay = store.getString(KEY_DAY, "") == day
        edit.putString(KEY_DAY, day)
            .putLong(KEY_TODAY, (if (sameDay) store.getLong(KEY_TODAY, 0L) else 0L) + seconds.toLong())
            .putLong(KEY_TOTAL, store.getLong(KEY_TOTAL, 0L) + seconds.toLong())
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

    fun clear(context: Context) {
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
}
