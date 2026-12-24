package top.izuna.yuling

import androidx.compose.material3.MaterialTheme
import android.os.Build
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import kotlin.math.roundToInt

/**
 * Compose adaptation of SalamPlayer's ordinary frost path:
 * ProgressiveBlurSourceCache retains the display list, ProgressiveBottomBlurRenderer
 * limits sampling to the strip + overscan at 0.5 scale, and HardwareRendererCompat
 * applies a CLAMP Gaussian blur. No liquid-glass shader or CPU bitmap readback.
 */
internal class FrostBackdrop(val source: GraphicsLayer) {
    var position by mutableStateOf(Offset.Zero)
    val revision = mutableLongStateOf(0L)
    var recorded = false
    /** 上一次把源内容录进离屏层的时间。玻璃底是模糊的，不需要逐帧重录。 */
    var lastRecordNanos = 0L
    private var readers by mutableIntStateOf(0)
    val needed get() = readers > 0

    @Composable
    fun observe() {
        DisposableEffect(this) {
            readers++
            onDispose { readers-- }
        }
    }

    fun sourceFramePresented() {
        // Publishing from source drawing must not make that drawing observe its own clock.
        Snapshot.withoutReadObservation { if (needed) revision.longValue += 1 }
    }
}

@Composable
internal fun rememberFrostBackdrop(): FrostBackdrop {
    val source = rememberGraphicsLayer()
    return remember(source) { FrostBackdrop(source) }
}

/** Keep the source and frosted player as siblings, so no previous glass enters the source. */
internal fun Modifier.frostSource(backdrop: FrostBackdrop): Modifier {
    if (Build.VERSION.SDK_INT < 31) return this
    return graphicsLayer()
        .onGloballyPositioned { backdrop.position = it.positionInRoot() }
        .drawWithContent {
            if (backdrop.needed && drawContext.canvas.nativeCanvas.isHardwareAccelerated) {
                // 玻璃后面那层本来就是模糊的，逐帧重录只有一个结果：背景在两次采样之间反复
                // 横跳（看着就是抽搐、反复闪），还白烧一遍全屏离屏渲染。这里限到 ~10fps。
                val now = System.nanoTime()
                if (!backdrop.recorded || now - backdrop.lastRecordNanos >= GLASS_RECORD_INTERVAL) {
                    backdrop.lastRecordNanos = now
                    backdrop.source.record { this@drawWithContent.drawContent() }
                    backdrop.recorded = true
                    backdrop.sourceFramePresented()
                }
            } else {
                backdrop.recorded = false
            }
            // 只把这一遍录制当作玻璃的采样源，绝不拿它替换本页绘制。
            // 之前这里用 drawLayer(source) 回贴快照，等于把整页（含歌词、粒子、光丝）
            // 钉在 15fps 的旧帧上：播放条一展开、按钮一起，粒子就“卡死”。实时绘制才不抽帧。
            drawContent()
        }
}

/** 100ms ≈ 10fps：模糊底的更新率。像素层不再回贴整页后，这里的成本只剩玻璃自己的采样。 */
private const val GLASS_RECORD_INTERVAL = 100_000_000L

@Composable
internal fun Modifier.frostedBackdrop(backdrop: FrostBackdrop, dark: Boolean): Modifier {
    backdrop.observe()
    val filtered = rememberGraphicsLayer()
    var position by remember { mutableStateOf(Offset.Zero) }
    val ground = MaterialTheme.colorScheme.background
    val tint = MaterialTheme.colorScheme.surfaceContainer.copy(alpha=if(dark) .70f else .63f)
    val fallback = MaterialTheme.colorScheme.surfaceContainer.copy(alpha=.94f)
    return onGloballyPositioned { position = it.positionInRoot() }.drawWithCache {
        val radius = 14.dp.toPx() // 20dp 那档把背景糊成一片灰，14dp 既有玻璃感又看得出内容。
        val overscan = maxOf(32.dp.toPx(), radius * 1.5f)
        val width = size.width + overscan * 2
        val height = size.height + overscan * 2
        // 0.5 采样再放大两倍，暗底上会留下明显的块状噪点和色带（就是「看着很糊」）；0.75 只在
        // 15fps 录一次，多出来的像素远比它省下的重采样便宜。
        val sample = IntSize(maxOf(1, (width * .75f).roundToInt()), maxOf(1, (height * .75f).roundToInt()))
        val sx = sample.width / width
        val sy = sample.height / height
        val relative = position - backdrop.position
        val supported = Build.VERSION.SDK_INT >= 31
        if (supported) filtered.renderEffect = BlurEffect(radius * minOf(sx, sy), radius * minOf(sx, sy), TileMode.Clamp)
        var recordedRevision = Long.MIN_VALUE
        onDrawWithContent {
            val revision = backdrop.revision.longValue
            if (supported && backdrop.recorded && !backdrop.source.isReleased && drawContext.canvas.nativeCanvas.isHardwareAccelerated) {
                if (recordedRevision != revision) {
                    // This offscreen target is only the pill's neighborhood, never the screen.
                    filtered.record(size = sample) {
                        drawRect(ground)
                        scale(sx, sy, Offset.Zero) {
                            translate(overscan - relative.x, overscan - relative.y) {
                                drawLayer(backdrop.source)
                            }
                        }
                    }
                    recordedRevision = revision
                }
                translate(-overscan, -overscan) {
                    scale(1f / sx, 1f / sy, Offset.Zero) { drawLayer(filtered) }
                }
                drawRect(tint)
            } else {
                drawRect(fallback)
            }
            // Player text, artwork and controls are drawn after the frost, at full resolution.
            drawContent()
        }
    }
}
