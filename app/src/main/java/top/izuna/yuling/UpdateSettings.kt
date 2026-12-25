// Settings -> About: the two auto-update switches, persisted on their own.
package top.izuna.yuling

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

internal class UpdateSettings(context: Context) {
    private val store = context.getSharedPreferences("update", Context.MODE_PRIVATE)

    /** 自动检查更新：打开后前台时自己查，查到新版本就弹更新页。 */
    var autoCheck by mutableStateOf(store.getBoolean("auto-check", false))
        private set

    fun applyAutoCheck(enabled: Boolean) {
        if (autoCheck == enabled) return
        autoCheck = enabled
        store.edit().putBoolean("auto-check", enabled).apply()
    }

    /** 每两小时检测一次最新安装包。 */
    var intervalCheck by mutableStateOf(store.getBoolean("interval-check", false))
        private set

    fun applyIntervalCheck(enabled: Boolean) {
        if (intervalCheck == enabled) return
        intervalCheck = enabled
        store.edit().putBoolean("interval-check", enabled).apply()
    }

    /** 已经弹过、被点「稍后」的版本：同一个版本不再反复打扰。 */
    var promptedVersion by mutableStateOf(store.getString("prompted-version", "").orEmpty())
        private set

    fun markPrompted(version: String) {
        if (promptedVersion == version) return
        promptedVersion = version
        store.edit().putString("prompted-version", version).apply()
    }
}
