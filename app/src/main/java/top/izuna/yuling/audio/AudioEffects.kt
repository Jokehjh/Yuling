package top.izuna.yuling.audio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import androidx.compose.runtime.*
import top.izuna.yuling.bridge.FoliaBridge
import kotlinx.coroutines.*

/**
 * Process lifetime owner, independent of settings windows and media notification lifecycle.
 *
 * 音频链路现在是「正常电平直出」：Rust 侧 AAudio 按 1.0 倍率送 PCM（低音合成在这层做），
 * 不再需要 DynamicsProcessing 把 −55 dB 的余量补回去。这样系统录屏、投屏、蓝牙/车机
 * 以及不支持 DP 的机型拿到的都是正常音量，也去掉了「DP 没挂上就整条静音」的失败路径。
 */
internal class AudioEffects(context: Context,private val bridge: FoliaBridge,val appearanceChanged: ()->Unit) {
    val settings=BassSettings(context)
    var status by mutableStateOf("等待播放")
        private set
    var speaker by mutableStateOf(false)
        private set
    private val manager=context.getSystemService(AudioManager::class.java)
    private val scope=CoroutineScope(SupervisorJob()+Dispatchers.IO)
    @Volatile private var lastMuted: Boolean?=null
    private fun syncSystemMute() {
        val streamVol=manager.getStreamVolume(AudioManager.STREAM_MUSIC)
        val muted=streamVol<=0 || manager.isStreamMute(AudioManager.STREAM_MUSIC)
        if(lastMuted!=muted) {
            lastMuted=muted
            bridge.setSystemMuted(muted)
        }
    }
    init {
        syncSystemMute()
        // React immediately to hardware volume keys so muting to 0 stops the note tail right away.
        runCatching {
            val receiver=object: BroadcastReceiver() {
                override fun onReceive(ctx: Context?,intent: Intent?) { syncSystemMute() }
            }
            val filter=IntentFilter("android.media.VOLUME_CHANGED_ACTION").apply {
                addAction("android.media.STREAM_MUTE_CHANGED_ACTION")
            }
            if(Build.VERSION.SDK_INT>=33) context.registerReceiver(receiver,filter,Context.RECEIVER_EXPORTED)
            else context.registerReceiver(receiver,filter)
        }
        scope.launch {
        var token=0L;var device=0;var lastDevice=-1
        var previous: Triple<Boolean,Float,Pair<Float,Float>>?=null
        var previousGain=Float.NaN
        while(isActive) {
            try {
                syncSystemMute()
                val output=bridge.audioOutput()
                if(output.token!=token){token=output.token;device=output.device;lastDevice=-1}
                if(output.device!=device) device=output.device
                if(device!=lastDevice) {
                    lastDevice=device
                    val devices=manager.getDevices(AudioManager.GET_DEVICES_OUTPUTS)
                    // Use the actual AAudio output ID. Unknown routing never enables speaker bass.
                    speaker=devices.firstOrNull {it.id==device}?.type==AudioDeviceInfo.TYPE_BUILTIN_SPEAKER
                }
                val volume=manager.getStreamVolume(AudioManager.STREAM_MUSIC).toFloat()/manager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
                val gainDb=settings.value.gainDb
                if(gainDb!=previousGain){bridge.setOutputGain(gainDb);previousGain=gainDb}
                // 低音合成只加在扬声器上（外接耳机/车机保持原样），与旧版行为一致。
                val bassOn=settings.value.enabled&&speaker&&Build.VERSION.SDK_INT>=28
                val strength=settings.strength(volume)
                val cutoffs=settings.cutoffs()
                val knobs=Triple(bassOn,strength,cutoffs)
                if(knobs!=previous){bridge.setBassProcessing(knobs.first,knobs.second,knobs.third.first,knobs.third.second);previous=knobs}
                status=when {
                    token==0L -> "等待播放"
                    output.error!=0 -> "音频输出中断（${output.error}）"
                    bassOn -> "正常电平输出 · 低音增强 ${strength.toInt()}"
                    speaker -> "正常电平输出 · 扬声器"
                    else -> "正常电平输出 · 外接设备"
                }
            } catch(error: Exception){status=error.message?:"音频线路异常"}
            delay(100)
        }
    }}
}
