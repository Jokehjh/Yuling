// Shared spring press feedback: replaces the grey Material ripple with a squash-and-bounce.
package top.izuna.yuling

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer

/**
 * Returns a graphicsLayer modifier that squashes the control while pressed, plus the
 * interaction source to hand to `clickable(indication = null)` so no grey ripple appears.
 */
@Composable
internal fun rememberPressModifier(
    pressedScale: Float = 0.94f,
    dampingRatio: Float = 0.45f,
): Pair<Modifier, MutableInteractionSource> {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) pressedScale else 1f,
        animationSpec = spring(dampingRatio = dampingRatio, stiffness = Spring.StiffnessMediumLow),
        label = "press",
    )
    val modifier = Modifier.graphicsLayer {
        scaleX = scale
        scaleY = scale
    }
    return modifier to source
}
