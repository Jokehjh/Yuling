// Welcome screen: shown on first launch and again after every update.
// Icon flies in from the side and bounces into the middle, then the copy unfolds, then "开始使用"
// wipes the whole page away with a circle that grows out of the centre.
package top.izuna.yuling

import android.graphics.BitmapFactory
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlin.math.hypot

private val introPoints = listOf(
    "本地与在线曲库，收在同一个书架",
    "逐字歌词，跟着你唱到哪里",
    "队列可回溯，下载可批量，听歌有统计",
)

@Composable
internal fun IntroScreen(onDone: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    val context = LocalContext.current
    val plainBg = colors.background
    val screenWidthDp = LocalConfiguration.current.screenWidthDp

    // crop the transparent ring around the launcher artwork so it fills the plate.
    val iconBitmap = remember {
        runCatching {
            val src = BitmapFactory.decodeResource(context.resources, R.mipmap.ic_launcher_foreground)
            val w = src.width
            val h = src.height
            var l = w; var t = h; var r = -1; var b = -1
            val pixels = IntArray(w * h)
            src.getPixels(pixels, 0, w, 0, 0, w, h)
            for (y in 0 until h) for (x in 0 until w) {
                if (pixels[y * w + x] ushr 24 > 8) {
                    if (x < l) l = x; if (x > r) r = x
                    if (y < t) t = y; if (y > b) b = y
                }
            }
            if (r <= l || b <= t) src.asImageBitmap()
            else android.graphics.Bitmap.createBitmap(src, l, t, r - l + 1, b - t + 1).asImageBitmap()
        }.getOrNull()
    }

    // icon: slides in from the left edge, then a soft spring pulls it into the centre.
    val slide = remember { Animatable(1f) }
    val settle = remember { Animatable(0.78f) }
    // copy: one shared progress value, each line reads a different slice of it.
    val unfold = remember { Animatable(0f) }
    var leaving by remember { mutableStateOf(false) }
    val wipe = remember { Animatable(0f) }

    LaunchedEffect(Unit) {
        slide.animateTo(0f, spring<Float>(dampingRatio = 0.55f, stiffness = Spring.StiffnessLow))
        settle.animateTo(1f, spring<Float>(dampingRatio = 0.34f, stiffness = Spring.StiffnessMediumLow))
        delay(90)
        unfold.animateTo(1f, tween(1100, easing = FastOutSlowInEasing))
    }
    LaunchedEffect(leaving) {
        if (leaving) {
            wipe.animateTo(1f, tween(700, easing = FastOutSlowInEasing))
            onDone()
        }
    }

    val pressSource = remember { MutableInteractionSource() }
    val pressed by pressSource.collectIsPressedAsState()
    val pressScale by animateFloatAsState(
        targetValue = if (pressed) 0.93f else 1f,
        animationSpec = spring(dampingRatio = 0.35f, stiffness = Spring.StiffnessMediumLow),
        label = "introPress",
    )

    fun reveal(slice: Float): Float = ((unfold.value - slice) / 0.30f).coerceIn(0f, 1f)

    Surface(modifier = Modifier.fillMaxSize(), color = plainBg) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(plainBg, colors.primary.copy(alpha = 0.10f), plainBg)
                    )
                ),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .safeDrawingPadding()
                    .padding(horizontal = 32.dp, vertical = 36.dp),
                verticalArrangement = Arrangement.SpaceBetween,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Spacer(Modifier.height(48.dp))
                    // icon plate, entering from the left
                    Box(
                        modifier = Modifier
                            .offset(x = (slide.value * -(screenWidthDp + 120)).dp)
                            .graphicsLayer {
                                scaleX = settle.value
                                scaleY = settle.value
                                rotationZ = slide.value * -16f
                                shadowElevation = 18.dp.toPx()
                                shape = RoundedCornerShape(34.dp)
                                clip = true
                            }
                            .size(118.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        iconBitmap?.let {
                            Image(
                                bitmap = it,
                                contentDescription = null,
                                modifier = Modifier.fillMaxSize(),
                            )
                        }
                    }
                    Spacer(Modifier.height(30.dp))
                    Text(
                        "屿灵",
                        color = colors.onSurface,
                        fontSize = 40.sp,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.graphicsLayer {
                            alpha = reveal(0f)
                            translationY = (1f - reveal(0f)) * 18.dp.toPx()
                        },
                    )
                    Spacer(Modifier.height(12.dp))
                    Text(
                        "每一首歌，都有落脚的地方。",
                        color = colors.onSurfaceVariant,
                        fontSize = 15.sp,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.graphicsLayer {
                            alpha = reveal(0.10f)
                            translationY = (1f - reveal(0.10f)) * 18.dp.toPx()
                        },
                    )
                    Spacer(Modifier.height(40.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        introPoints.forEachIndexed { i, line ->
                            val a = reveal(0.24f + i * 0.16f)
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                modifier = Modifier.graphicsLayer {
                                    alpha = a
                                    translationY = (1f - a) * 22.dp.toPx()
                                },
                            ) {
                                Box(Modifier.size(6.dp).background(colors.primary, CircleShape))
                                Text(line, color = colors.onSurface, fontSize = 14.sp)
                            }
                        }
                    }
                }
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    val fa = reveal(0.72f)
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .graphicsLayer {
                                alpha = fa
                                scaleX = pressScale
                                scaleY = pressScale
                                translationY = (1f - fa) * 26.dp.toPx()
                            }
                            .background(colors.primary, RoundedCornerShape(50))
                            .clickable(
                                interactionSource = pressSource,
                                indication = null,
                                enabled = fa > 0.9f && !leaving,
                                role = Role.Button,
                            ) { leaving = true }
                            .padding(vertical = 16.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("开始使用", color = colors.onPrimary, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                    }
                    Text(
                        "没有网络，岛上也有歌。",
                        color = colors.onSurfaceVariant,
                        fontSize = 12.sp,
                        modifier = Modifier.fillMaxWidth().graphicsLayer { alpha = reveal(0.80f) },
                        textAlign = TextAlign.Center,
                    )
                }
            }
            // exiting: a growing disc of the page colour dissolves everything out from the centre.
            if (wipe.value > 0f) {
                Canvas(Modifier.fillMaxSize()) {
                    val max = hypot(size.width / 2f, size.height / 2f)
                    drawCircle(
                        color = plainBg,
                        radius = max * wipe.value,
                        center = Offset(size.width / 2f, size.height / 2f),
                    )
                }
            }
            if (wipe.value >= 1f) Box(Modifier.fillMaxSize().background(plainBg))
        }
    }
}
