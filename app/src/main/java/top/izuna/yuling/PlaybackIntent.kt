// What the user last asked the transport to do, as opposed to what it is doing now.
// Every self-healing path in FoliaPlayer has to consult this first: a pause the user pressed must
// stay paused, no matter how long it lasts. Without it, a "pause nobody asked for" heuristic cannot
// tell a finger on the button from a game stealing audio focus.
package top.izuna.yuling

import android.os.SystemClock

internal object PlaybackIntent {
    /** True once playback has been started and the user has not paused it since. */
    @Volatile
    var wantsPlay: Boolean = false
        private set

    @Volatile
    var pausedAt: Long = 0L
        private set

    fun userPlaying() {
        wantsPlay = true
        pausedAt = 0L
    }

    fun userPaused() {
        wantsPlay = false
        pausedAt = SystemClock.uptimeMillis()
    }
}
