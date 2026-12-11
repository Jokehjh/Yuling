// One modifier that gives every tappable surface the same spring press feedback.
package top.izuna.yuling

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput

/** Shared press spring, so every control answers with exactly the same feel. */
internal val PressSpring = spring<Float>(
    dampingRatio = 0.42f,
    stiffness = Spring.StiffnessMediumLow,
)

/**
 * Squashes the surface while a finger is down, then lets it overshoot back with a spring.
 *
 * Pointer events are observed in the Initial pass without consuming them, so the target's own
 * `clickable` still receives the tap; only the visual changes. The scale is read inside the
 * graphics layer, so a press re-draws one cached layer instead of recomposing the surface.
 */
@Suppress("DEPRECATION")
internal fun Modifier.springPress(pressedScale: Float = 0.94f): Modifier = composed {
    val pressed = remember { mutableStateOf(false) }
    val scale = remember { Animatable(1f) }
    LaunchedEffect(pressed.value) {
        scale.animateTo(if (pressed.value) pressedScale else 1f, PressSpring)
    }
    this
        .graphicsLayer {
            scaleX = scale.value
            scaleY = scale.value
        }
        .pointerInput(pressedScale) {
            awaitEachGesture {
                awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                pressed.value = true
                waitForUpOrCancellation(pass = PointerEventPass.Initial)
                pressed.value = false
            }
        }
}
