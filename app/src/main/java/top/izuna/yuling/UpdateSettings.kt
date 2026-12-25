// Settings -> About: the auto-update switch, persisted on its own.
package top.izuna.yuling

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

internal class UpdateSettings(context: Context) {
    private val store = context.getSharedPreferences("update", Context.MODE_PRIVATE)

    /** 自动检查更新：打开后启动与回到前台时自己查，查到新版本就弹更新页。 */
    var autoCheck by mutableStateOf(store.getBoolean("auto-check", false))
        private set

    fun applyAutoCheck(enabled: Boolean) {
        if (autoCheck == enabled) return
        autoCheck = enabled
        store.edit().putBoolean("auto-check", enabled).apply()
    }
}
