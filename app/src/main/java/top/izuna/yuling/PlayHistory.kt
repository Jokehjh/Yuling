// Recently played history: the last 200 tracks, deduplicated, newest first.
package top.izuna.yuling

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import top.izuna.yuling.bridge.LibraryTrack

internal object PlayHistory {
    private const val PREFS = "yuling.history"
    private const val KEY = "tracks"
    private const val LIMIT = 200

    internal data class Entry(
        val id: Long,
        val title: String,
        val artist: String,
        val album: String,
        val path: String,
        val hasCover: Boolean,
        val provider: String,
        val onlineId: String,
        val coverUrl: String,
        val sourceMetadata: String,
        val durationSeconds: Double,
        val playedAt: Long,
    ) {
        val key: String get() = if (onlineId.isNotBlank()) "$provider|$onlineId" else "local|$id"
        fun toTrack(): LibraryTrack = LibraryTrack(
            id = id,
            title = title,
            artist = artist,
            album = album,
            durationSeconds = durationSeconds,
            path = path,
            hasCover = hasCover,
            provider = provider,
            onlineId = onlineId,
            coverUrl = coverUrl,
            sourceMetadata = sourceMetadata,
        )
    }

    private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun list(context: Context): List<Entry> = runCatching {
        val raw = prefs(context).getString(KEY, null) ?: return emptyList()
        val array = JSONArray(raw)
        buildList {
            for (index in 0 until array.length()) {
                val json = array.optJSONObject(index) ?: continue
                add(
                    Entry(
                        id = json.optLong("id"),
                        title = json.optString("title"),
                        artist = json.optString("artist"),
                        album = json.optString("album"),
                        path = json.optString("path"),
                        hasCover = json.optBoolean("hasCover"),
                        provider = json.optString("provider"),
                        onlineId = json.optString("onlineId"),
                        coverUrl = json.optString("coverUrl"),
                        sourceMetadata = json.optString("sourceMetadata"),
                        durationSeconds = json.optDouble("durationSeconds"),
                        playedAt = json.optLong("playedAt"),
                    )
                )
            }
        }
    }.getOrDefault(emptyList())

    /** Puts [track] on top; a track already in the list moves up instead of repeating. */
    fun add(context: Context, track: LibraryTrack) {
        if (track.title.isBlank()) return
        runCatching {
            val entry = Entry(
                id = track.id,
                title = track.title,
                artist = track.artist,
                album = track.album,
                path = track.path,
                hasCover = track.hasCover,
                provider = track.provider,
                onlineId = track.onlineId,
                coverUrl = track.coverUrl,
                sourceMetadata = track.sourceMetadata,
                durationSeconds = track.durationSeconds,
                playedAt = System.currentTimeMillis(),
            )
            val existing = list(context)
            if (existing.firstOrNull()?.key == entry.key) return
            val merged = (existing.filterNot { it.key == entry.key }.take(LIMIT - 1)) + entry
            write(context, merged)
        }
    }

    fun clear(context: Context) {
        prefs(context).edit().remove(KEY).apply()
    }

    private fun write(context: Context, entries: List<Entry>) {
        val array = JSONArray()
        entries.forEach { entry ->
            array.put(JSONObject().apply {
                put("id", entry.id)
                put("title", entry.title)
                put("artist", entry.artist)
                put("album", entry.album)
                put("path", entry.path)
                put("hasCover", entry.hasCover)
                put("provider", entry.provider)
                put("onlineId", entry.onlineId)
                put("coverUrl", entry.coverUrl)
                put("sourceMetadata", entry.sourceMetadata)
                put("durationSeconds", entry.durationSeconds)
                put("playedAt", entry.playedAt)
            })
        }
        prefs(context).edit().putString(KEY, array.toString()).apply()
    }
}
