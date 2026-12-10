// Render compatibility: when the GPU struggles with frosted backdrops, drop them and paint flat fills.
package top.izuna.yuling

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

object RenderCompat {
    private const val PREFS = "yuling.display"
    private const val KEY = "compat-render"

    var enabled by mutableStateOf(false)
        private set

    fun init(context: Context) {
        enabled = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getBoolean(KEY, false)
    }

    fun toggle(context: Context): Boolean {
        enabled = !enabled
        context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY, enabled).apply()
        return enabled
    }
}
