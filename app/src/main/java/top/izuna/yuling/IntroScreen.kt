// One-time welcome screen: three lines about what this player does, then straight into the app.
package top.izuna.yuling

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val introPoints = listOf(
    "本地曲库 + 三方平台",
    "逐字跟唱歌词与桌面悬浮词",
    "随机回溯、批量下载、听歌统计",
)

/** Shown once; no sponsor banners, no language picker — just what the player is and one way in. */
@Composable
internal fun IntroScreen(onDone: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Surface(modifier = Modifier.fillMaxSize(), color = colors.background) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(colors.background, colors.primary.copy(alpha = 0.10f), colors.background)
                    )
                )
                .safeDrawingPadding()
                .padding(horizontal = 32.dp, vertical = 40.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Text("屿灵", color = colors.onSurface, fontSize = 34.sp, fontWeight = FontWeight.SemiBold)
                Text(
                    "让每一首曲子，都有自己的位置。",
                    color = colors.onSurfaceVariant,
                    fontSize = 15.sp,
                )
                Spacer(Modifier.height(18.dp))
                introPoints.forEach { line ->
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Box(Modifier.size(6.dp).background(colors.primary, CircleShape))
                        Text(line, color = colors.onSurface, fontSize = 14.sp)
                    }
                }
            }
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(colors.primary, RoundedCornerShape(50))
                        .springPress().clickable(role = Role.Button) { onDone() }
                        .padding(vertical = 15.dp),
                    horizontalArrangement = Arrangement.Center,
                ) {
                    Text("开始使用", color = colors.onPrimary, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                }
                Text(
                    "开与不开网络，音乐都在。",
                    color = colors.onSurfaceVariant,
                    fontSize = 12.sp,
                    modifier = Modifier.fillMaxWidth(),
                    textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                )
            }
        }
    }
}
