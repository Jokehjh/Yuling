package top.izuna.yuling

import android.content.Context
import androidx.compose.runtime.*

/** Shared by live and cached scenes; opt-in only, persisted across process restarts. */
internal class DisplaySettings(context: Context) {
    private val store=context.getSharedPreferences("display",Context.MODE_PRIVATE)
    var themeMode by mutableStateOf(store.getString("theme-mode","system")?:"system")
        private set
    fun dark(system: Boolean)=when(themeMode) {"dark"->true;"light"->false;else->system}
    fun setTheme(mode: String) {
        require(mode in setOf("system","light","dark"))
        themeMode=mode;store.edit().putString("theme-mode",mode).apply()
        onFloatingLyricsChanged?.invoke()
    }
    var uiScalePercent by mutableIntStateOf(store.getInt("ui-scale-percent",100).coerceIn(75,160))
        private set
    fun setUiScale(percent: Int) {
        val clamped=percent.coerceIn(75,160)
        if(uiScalePercent==clamped) return
        uiScalePercent=clamped
        store.edit().putInt("ui-scale-percent",clamped).commit()
    }
    /** 光丝浮光：播放条头像外缘那圈光。形态 0 随机 / 1 花 / 2 轨道 / 3 水波 / 4 蝶翼 / 5 电流。 */
    var silkHaloEnabled by mutableStateOf(store.getBoolean("silk-halo",true))
        private set
    fun setSilkHalo(enabled: Boolean) {
        if(silkHaloEnabled==enabled) return
        silkHaloEnabled=enabled
        store.edit().putBoolean("silk-halo",enabled).apply()
    }
    var silkShape by mutableIntStateOf(store.getInt("silk-shape",0).coerceIn(0,5))
        private set
    fun setSilkShapeIndex(shape: Int) {
        val clamped=shape.coerceIn(0,5)
        if(silkShape==clamped) return
        silkShape=clamped
        store.edit().putInt("silk-shape",clamped).apply()
    }
    var silkPalette by mutableIntStateOf(store.getInt("silk-palette",3).coerceIn(0,3))
        private set
    fun setSilkPaletteIndex(index: Int) {
        val clamped=index.coerceIn(0,3)
        if(silkPalette==clamped) return
        silkPalette=clamped
        store.edit().putInt("silk-palette",clamped).apply()
    }
    /**
     * 屿灵智能过渡：一首歌收尾前把输出渐弱，切到下一首再渐强，接缝处不留空档。
     * 只有一种接法：屿灵 Crossfade，按滑块时长线性淡出、切歌后渐强。
     */
    /**
     * 屿灵智能过渡暂时下线：正式版先不提供，等内测版那套双声部做好、验稳了再放上来。
     * 这里恒为 false，所以音频线程拿到的窗口永远是 0 —— 完全不淡、不提前，
     * 一首歌播到最后一帧才换下一首。设置里的开关和滑杆也一并移除了。
     */
    val transitionEnabled: Boolean get() = false
    /** 保留接口，避免残留调用点编译不过。暂时下线，不做任何事。 */
    fun setTransition(@Suppress("UNUSED_PARAMETER") enabled: Boolean) = Unit
    // key 从 transition-seconds 换成 transition-overlap：0.5.171 那版默认 5 秒已经写进
    // 一批人的偏好里，继续用旧 key 会让新默认形同没改。
    var transitionSeconds by mutableIntStateOf(store.getInt("transition-overlap",10).coerceIn(3,12))
        private set
    fun applyTransitionSeconds(seconds: Int) {
        val clamped=seconds.coerceIn(3,12)
        if(transitionSeconds==clamped) return
        transitionSeconds=clamped
        store.edit().putInt("transition-overlap",clamped).apply()
    }
    var hdrEnabled by mutableStateOf(store.getBoolean("hdr-enabled",false))
        private set
    fun setHdr(enabled: Boolean) {
        if(hdrEnabled==enabled) return
        hdrEnabled=enabled
        store.edit().putBoolean("hdr-enabled",enabled).apply()
    }
    var centerMusicBarEnabled by mutableStateOf(store.getBoolean("center-music-bar",false))
        private set
    fun setCenterMusicBar(enabled: Boolean) {
        if(centerMusicBarEnabled==enabled) return
        centerMusicBarEnabled=enabled
        store.edit().putBoolean("center-music-bar",enabled).apply()
    }
    /** 屏幕常亮：开着的时候只要屿灵在前台，屏幕就不会自己熄。 */
    var keepScreenOn by mutableStateOf(store.getBoolean("keep-screen-on",false))
        private set
    fun setStayAwake(enabled: Boolean) {
        if(keepScreenOn==enabled) return
        keepScreenOn=enabled
        store.edit().putBoolean("keep-screen-on",enabled).apply()
    }
    var lyricsTapToHideEnabled by mutableStateOf(store.getBoolean("lyrics-tap-to-hide",true))
        private set
    fun setLyricsTapToHide(enabled: Boolean) {
        if(lyricsTapToHideEnabled==enabled) return
        lyricsTapToHideEnabled=enabled
        store.edit().putBoolean("lyrics-tap-to-hide",enabled).apply()
    }
    var lyricsAutoHideEnabled by mutableStateOf(store.getBoolean("lyrics-auto-hide",true))
        private set
    fun setLyricsAutoHide(enabled: Boolean) {
        if(lyricsAutoHideEnabled==enabled) return
        lyricsAutoHideEnabled=enabled
        store.edit().putBoolean("lyrics-auto-hide",enabled).apply()
    }
    var lyricsAutoHideSeconds by mutableIntStateOf(store.getInt("lyrics-auto-hide-sec",4).coerceIn(2,15))
        private set
    fun setLyricsAutoHideDelay(seconds: Int) {
        val clamped=seconds.coerceIn(2,15)
        if(lyricsAutoHideSeconds==clamped) return
        lyricsAutoHideSeconds=clamped
        store.edit().putInt("lyrics-auto-hide-sec",clamped).apply()
    }
    var onFloatingLyricsChanged: (() -> Unit)? = null
    var floatingLyricsEnabled by mutableStateOf(store.getBoolean("floating-lyrics-enabled",false))
        private set
    fun setFloatingLyrics(enabled: Boolean) {
        if(floatingLyricsEnabled==enabled) return
        floatingLyricsEnabled=enabled
        store.edit().putBoolean("floating-lyrics-enabled",enabled).apply()
        onFloatingLyricsChanged?.invoke()
    }
    var floatingLyricsTwoLines by mutableStateOf(store.getBoolean("floating-lyrics-two-lines",true))
        private set
    fun setFloatingLyricsTwoLinesMode(twoLines: Boolean) {
        if(floatingLyricsTwoLines==twoLines) return
        floatingLyricsTwoLines=twoLines
        store.edit().putBoolean("floating-lyrics-two-lines",twoLines).apply()
        onFloatingLyricsChanged?.invoke()
    }
    var floatingLyricsFontSp by mutableIntStateOf(store.getInt("floating-lyrics-font-sp",19).coerceIn(12,120))
        private set
    fun setFloatingLyricsFontSize(sp: Int) {
        val clamped=sp.coerceIn(12,120)
        if(floatingLyricsFontSp==clamped) return
        floatingLyricsFontSp=clamped
        store.edit().putInt("floating-lyrics-font-sp",clamped).apply()
        onFloatingLyricsChanged?.invoke()
    }
    var floatingLyricsKeepScreenOn by mutableStateOf(store.getBoolean("floating-lyrics-keep-screen-on",false))
        private set
    fun setFloatingLyricsKeepScreen(enabled: Boolean) {
        if(floatingLyricsKeepScreenOn==enabled) return
        floatingLyricsKeepScreenOn=enabled
        store.edit().putBoolean("floating-lyrics-keep-screen-on",enabled).apply()
        onFloatingLyricsChanged?.invoke()
    }
    var floatingLyricsLocked by mutableStateOf(store.getBoolean("floating-lyrics-locked",false))
        private set
    fun setFloatingLyricsLock(locked: Boolean) {
        if(floatingLyricsLocked==locked) return
        floatingLyricsLocked=locked
        store.edit().putBoolean("floating-lyrics-locked",locked).apply()
        onFloatingLyricsChanged?.invoke()
    }
    var floatingLyricsColorIndex by mutableIntStateOf(store.getInt("floating-lyrics-color",0).coerceIn(0,4))
        private set
    fun setFloatingLyricsColor(index: Int) {
        val clamped=index.coerceIn(0,4)
        if(floatingLyricsColorIndex==clamped) return
        floatingLyricsColorIndex=clamped
        store.edit().putInt("floating-lyrics-color",clamped).apply()
        onFloatingLyricsChanged?.invoke()
    }
    fun floatingLyricsCenterX(landscape: Boolean): Int {
        val key=if(landscape) "floating-lyrics-cx-land" else "floating-lyrics-cx-port"
        return store.getInt(key,-1)
    }
    fun floatingLyricsY(landscape: Boolean): Int {
        val key=if(landscape) "floating-lyrics-y-land" else "floating-lyrics-y-port"
        return store.getInt(key,-1)
    }
    fun saveFloatingLyricsPos(landscape: Boolean, centerX: Int, y: Int) {
        val xKey=if(landscape) "floating-lyrics-cx-land" else "floating-lyrics-cx-port"
        val yKey=if(landscape) "floating-lyrics-y-land" else "floating-lyrics-y-port"
        store.edit().putInt(xKey,centerX).putInt(yKey,y).apply()
    }
}
