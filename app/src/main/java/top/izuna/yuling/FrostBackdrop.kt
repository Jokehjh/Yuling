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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlurEffect
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TileMode
import androidx.compose.ui.graphics.drawscope.Stroke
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
                // 横跳（看着就是抽搐、反复闪），还白烧一遍全屏离屏渲染。这里限到 ~15fps。
                val now = System.nanoTime()
                if (!backdrop.recorded || now - backdrop.lastRecordNanos >= GLASS_RECORD_INTERVAL) {
                    backdrop.lastRecordNanos = now
                    backdrop.source.record { this@drawWithContent.drawContent() }
                    backdrop.recorded = true
                    backdrop.sourceFramePresented()
                }
                drawLayer(backdrop.source)
            } else {
                backdrop.recorded = false
                drawContent()
            }
        }
}

/** 66ms ≈ 15fps：模糊底的更新率，够光滑也不会在帧间抖动。 */
private const val GLASS_RECORD_INTERVAL = 66_000_000L

/**
 * sampled = false 的轻量路径**不要用在铺满内容的容器上**：它画的是 .88/.84 不透明纯色底，
 * 会把底下的封面整张盖掉（首页卡片变成一片白雾就是这么来的）。真玻璃有模糊托底才透得出来。
 *
 * 真背景模糊要靠 frostSource 把**整页**录进一张离屏层再回贴：莫奈是 TextureView，等于每 66ms
 * 把整屏 8MB 纹理拷一遍，还要多一次全屏合成。播放条一露出来 needed 就从 false 变 true，
 * 整页就跟着一起掉帧——实测 33.7 帧 / 掉帧 100%。这些小面积控件模糊本身也看不出来
 * （底下就是纯色纸白或纯黑），所以常驻的走轻量玻璃：半透明底 + 顶部高光 + 底部压暗 + 细边，
 * 几笔矩形，零采样。弹出面板仍然用真模糊。
 */
@Composable
internal fun Modifier.frostedBackdrop(
    backdrop: FrostBackdrop,
    dark: Boolean,
    sampled: Boolean = true,
): Modifier {
    if (!sampled) {
        val card = MaterialTheme.colorScheme.surfaceContainer
        // 底色必须真的透：原来填 .84/.88 等于给控件盖一块不透明的白，首页每张专辑卡都被
        // 洗成白雾、封面整张看不见。降到 .46/.34 之后封面能透出三分之二，玻璃感还在。
        val body = card.copy(alpha = if (dark) .46f else .34f)
        val hi = Color.White.copy(alpha = if (dark) .075f else .20f)
        val lo = Color.Black.copy(alpha = if (dark) .12f else .05f)
        val edge = Color.White.copy(alpha = if (dark) .09f else .22f)
        return Modifier.drawBehind {
            drawRect(body)
            drawRect(Brush.verticalGradient(listOf(hi, Color.Transparent), 0f, size.height * .62f))
            drawRect(Brush.verticalGradient(listOf(Color.Transparent, lo), size.height * .55f, size.height))
            drawRect(edge, style = Stroke(width = 1f))
        }
    }
    backdrop.observe()
    val filtered = rememberGraphicsLayer()
    var position by remember { mutableStateOf(Offset.Zero) }
    val ground = MaterialTheme.colorScheme.background
    val tint = MaterialTheme.colorScheme.surfaceContainer.copy(alpha=if(dark) .70f else .63f)
    val fallback = MaterialTheme.colorScheme.surfaceContainer.copy(alpha=.94f)
    return onGloballyPositioned { position = it.positionInRoot() }.drawWithCache {
        val radius = 12.dp.toPx() // 20dp 糊成灰、14dp 仍偏肉，12dp 玻璃感在、字也透得出来。
        val overscan = maxOf(32.dp.toPx(), radius * 1.5f)
        val width = size.width + overscan * 2
        val height = size.height + overscan * 2
        // 采样从 .75 回落到 .55：RenderEffect 是每次 drawLayer 都现算的，.75 让每帧模糊面积涨到 .5 的
        // 2.25 倍，正是播放条一开就掉到 30 帧的来源；.55 只比原来多 21% 面积，块状噪点也不会回来。
        val sample = IntSize(maxOf(1, (width * .55f).roundToInt()), maxOf(1, (height * .55f).roundToInt()))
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
