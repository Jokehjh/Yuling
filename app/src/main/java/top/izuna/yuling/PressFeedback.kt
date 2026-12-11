// Shared spring press feedback: replaces the grey Material ripple with a squash-and-bounce.
package top.izuna.yuling

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer

/**
 * Returns a graphicsLayer modifier that squashes the control while pressed, plus the
 * interaction source to hand to `clickable(indication = null)` so no grey ripple appears.
 * The animated value is only touched during drawing, so pressing never triggers recomposition.
 */
@Composable
internal fun rememberPressModifier(
    pressedScale: Float = 0.94f,
    dampingRatio: Float = 0.45f,
): Pair<Modifier, MutableInteractionSource> {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale = remember { Animatable(1f) }
    LaunchedEffect(pressed) {
        scale.animateTo(
            if (pressed) pressedScale else 1f,
            spring(dampingRatio = dampingRatio, stiffness = Spring.StiffnessMediumLow),
        )
    }
    val modifier = Modifier.graphicsLayer {
        scaleX = scale.value
        scaleY = scale.value
    }
    return modifier to source
}
