// 自动更新：启动与回到前台时按开关查一次，查到新版本就把它挂出来给界面弹更新页。
package top.izuna.yuling

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.concurrent.atomic.AtomicBoolean

internal object UpdateCenter {
    /** 待弹出的更新；界面读到它就把更新页盖上来。 */
    var pending by mutableStateOf<YulingUpdater.Info?>(null)

    private const val COOLDOWN_MS = 10 * 60 * 1000L

    private val started = AtomicBoolean(false)

    @Volatile
    private var lastProbeAt = 0L

    fun start(context: Context) {
        if (!started.compareAndSet(false, true)) return
        val app = FoliaApp.from(context)
        if (!app.updateSettings.autoCheck) return
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch { probe(app) }
    }

    /** Activity 回到前台叫一下：刚把开关打开就能马上查一次，不用等重启。 */
    fun onForeground(context: Context) {
        val app = FoliaApp.from(context)
        if (!app.updateSettings.autoCheck) return
        if (System.currentTimeMillis() - lastProbeAt < COOLDOWN_MS) return
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch { probe(app) }
    }

    /** 点「暂不更新」：这次先收起来，不记账，下次冷启动仍会提示一次。 */
    fun dismiss() {
        pending = null
    }

    private suspend fun probe(app: FoliaApp) {
        lastProbeAt = System.currentTimeMillis()
        val info = withContext(Dispatchers.IO) {
            runCatching { YulingUpdater.check(app) }.getOrNull()
        } ?: return
        if (!YulingUpdater.isNewer(info.version, BuildConfig.VERSION_NAME)) return
        withContext(Dispatchers.Main) {
            if (pending == null) pending = info
        }
    }
}
