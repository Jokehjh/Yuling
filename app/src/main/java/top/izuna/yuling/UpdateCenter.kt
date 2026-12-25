// 自动更新的后台节奏：前台每分钟醒一次，按两个开关决定这一刻要不要真的联网查。
package top.izuna.yuling

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.concurrent.atomic.AtomicBoolean

internal object UpdateCenter {
    /** 待弹出的更新；界面读到它就把更新页盖上来。 */
    var pending by mutableStateOf<YulingUpdater.Info?>(null)

    private const val INTERVAL_MS = 2 * 60 * 60 * 1000L
    private const val FOREGROUND_COOLDOWN_MS = 10 * 60 * 1000L
    private const val TICK_MS = 60 * 1000L

    private val started = AtomicBoolean(false)
    private var loop: Job? = null

    @Volatile
    private var lastProbeAt = 0L

    fun start(context: Context) {
        if (!started.compareAndSet(false, true)) return
        val app = FoliaApp.from(context)
        loop = CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
            // 进程一起来先看一次：自动检查开着就查，别等一个小时。
            while (isActive) {
                val settings = app.updateSettings
                val now = System.currentTimeMillis()
                val idle = now - lastProbeAt
                val due = when {
                    settings.autoCheck && lastProbeAt == 0L -> true
                    settings.intervalCheck && idle >= INTERVAL_MS -> true
                    else -> false
                }
                if (due) probe(app)
                delay(TICK_MS)
            }
        }
    }

    /** Activity 回到前台叫一下：刚把开关打开就能马上查一次，不用等定时器。 */
    fun onForeground(context: Context) {
        val app = FoliaApp.from(context)
        if (!app.updateSettings.autoCheck && !app.updateSettings.intervalCheck) return
        if (System.currentTimeMillis() - lastProbeAt < FOREGROUND_COOLDOWN_MS) return
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch { probe(app) }
    }

    fun dismiss(context: Context, info: YulingUpdater.Info) {
        pending = null
        // 记下来，同一个版本不再反复弹；装了新版本后版本号变了，自然会再提示。
        FoliaApp.from(context).updateSettings.markPrompted(info.version)
    }

    private suspend fun probe(app: FoliaApp) {
        lastProbeAt = System.currentTimeMillis()
        val info = withContext(Dispatchers.IO) {
            runCatching { YulingUpdater.check(app) }.getOrNull()
        } ?: return
        if (!YulingUpdater.isNewer(info.version, BuildConfig.VERSION_NAME)) return
        if (app.updateSettings.promptedVersion == info.version) return
        withContext(Dispatchers.Main) { pending = info }
    }
}
