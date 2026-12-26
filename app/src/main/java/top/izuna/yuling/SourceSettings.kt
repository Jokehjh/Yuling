// Settings -> 高级: imported LX custom sources (paste a script link, recognize it, edit or delete).
package top.izuna.yuling

import android.content.ClipboardManager
import android.content.Context
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import top.izuna.yuling.motion.AppleSwitch
import top.izuna.yuling.bridge.CustomSourceInfo
import top.izuna.yuling.bridge.FoliaBridge
import top.izuna.yuling.motion.GlassSwitch
import top.izuna.yuling.spatial.sceneInk

/** Advanced lives under 统计 in the settings rail; everything here is opt-in tooling, not playback chrome. */
@Composable
internal fun AdvancedSettingsSection(bridge: FoliaBridge, dark: Boolean, interactive: Boolean) {
    var open by remember { mutableStateOf(false) }
    var count by remember { mutableIntStateOf(bridge.customSources().size) }
    if (open) {
        CustomSourcePage(bridge, dark, interactive) {
            open = false
            count = bridge.customSources().size
        }
    } else {
        WindowGroup(null, dark) {
            SettingsLink(
                title = "自定义音源",
                detail = if (count == 0) "还没有导入音源，点按添加" else "已导入 $count 个 · 点按管理",
                dark = dark,
            ) { open = true }
        }
        WindowText(
            "导入第三方 LX 音源脚本后，在线歌曲会先按这里的顺序向音源请求，全部失败再走平台接口。",
            sceneInk(dark).copy(alpha = .48f), 11, lineHeight = 16,
            modifier = Modifier.padding(start = 3.dp, top = 8.dp),
        )
    }
}

@Composable
private fun SettingsLink(title: String, detail: String, dark: Boolean, onClick: () -> Unit) {
    val ink = sceneInk(dark)
    val accent = MaterialTheme.colorScheme.primary
    val interaction = remember { MutableInteractionSource() }
    Row(
        Modifier.fillMaxWidth().heightIn(min = 64.dp)
            .semantics(mergeDescendants = true) { contentDescription = "$title，$detail" }
            .springPress().clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            WindowText(title, ink, 15, FontWeight.Medium, lineHeight = 22)
            WindowText(detail, ink.copy(alpha = .55f), 12, lineHeight = 18)
        }
        WindowText("›", accent.copy(alpha = .8f), 20, FontWeight.Medium, lineHeight = 22)
    }
}

@Composable
private fun CustomSourcePage(bridge: FoliaBridge, dark: Boolean, interactive: Boolean, onBack: () -> Unit) {
    val ink = sceneInk(dark)
    val accent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error
    val context = LocalContext.current
    var sources by remember { mutableStateOf(bridge.customSources()) }
    var job by remember { mutableStateOf(bridge.sourceJobSnapshot()) }
    var url by remember { mutableStateOf("") }
    var notice by remember { mutableStateOf<String?>(null) }
    var pending by remember { mutableStateOf("import") }
    var seenFinished by remember { mutableStateOf(job.finished) }
    var editing by remember { mutableStateOf<CustomSourceInfo?>(null) }
    var editUrl by remember { mutableStateOf("") }
    var deleting by remember { mutableStateOf<CustomSourceInfo?>(null) }

    BackHandler(enabled = interactive) { onBack() }

    // One worker serialises import/enable/delete/replace, so polling its snapshot keeps the list truthful.
    LaunchedEffect(job.running) {
        while (bridge.sourceJobSnapshot().running) {
            delay(180)
            job = bridge.sourceJobSnapshot()
        }
        job = bridge.sourceJobSnapshot()
        sources = bridge.customSources()
    }
    LaunchedEffect(job.finished) {
        if (job.finished != seenFinished && !job.running) {
            seenFinished = job.finished
            sources = bridge.customSources()
            val succeeded = job.errorKey.isEmpty()
            notice = when {
                !succeeded -> null
                pending == "replace" -> "已替换"
                pending == "import" -> "导入成功"
                else -> null
            }
            if (succeeded && (pending == "import" || pending == "replace")) {
                url = ""
                editing = null
                editUrl = ""
            }
        }
    }

    fun paste() {
        val clip = (context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager)?.primaryClip
        val text = clip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.text?.toString()?.trim()
        if (!text.isNullOrEmpty()) {
            url = text
            notice = null
        }
    }

    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(
            Modifier.fillMaxWidth().semantics { contentDescription = "返回高级" }
                .springPress().clickable(role = Role.Button) { onBack() }
                .padding(vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            WindowText("‹", accent, 20, FontWeight.Medium, lineHeight = 22)
            WindowText("高级", ink.copy(alpha = .62f), 14, FontWeight.Medium, lineHeight = 20)
        }

        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            WindowText("自定义音源", ink, 18, FontWeight.SemiBold, lineHeight = 24)
            WindowText(
                "复制音源脚本的下载链接，粘贴后点击导入。仅导入你信任的脚本。",
                ink.copy(alpha = .52f), 12, lineHeight = 18,
            )
        }

        WindowGroup(null, dark) {
            Row(
                Modifier.fillMaxWidth().padding(vertical = 6.dp)
                    .background(ink.copy(alpha = .06f), RoundedCornerShape(14.dp))
                    .border(1.dp, accent.copy(alpha = .30f), RoundedCornerShape(14.dp))
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Box(Modifier.weight(1f)) {
                    if (url.isEmpty()) {
                        WindowText("粘贴音源脚本的下载链接", ink.copy(alpha = .38f), 13, lineHeight = 19)
                    }
                    BasicTextField(
                        value = url,
                        onValueChange = { url = it; notice = null },
                        enabled = !job.running,
                        singleLine = true,
                        cursorBrush = SolidColor(accent),
                        textStyle = TextStyle(color = ink, fontSize = 13.sp, lineHeight = 19.sp, fontWeight = FontWeight.Medium),
                        modifier = Modifier.fillMaxWidth().semantics { contentDescription = "音源链接" },
                    )
                }
                TextAction("粘贴", accent.copy(alpha = if (job.running) .4f else .9f), enabled = !job.running, onClick = ::paste)
            }
            if (url.isNotEmpty() && !job.running) {
                TextAction("清空", ink.copy(alpha = .5f)) { url = "" }
            }
            Row(Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 6.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                PrimaryAction(
                    text = if (job.running) "正在处理…" else "导入",
                    enabled = !job.running && url.isNotBlank(),
                    accent = accent, dark = dark,
                ) {
                    notice = null
                    pending = "import"
                    bridge.beginSourceImport(url.trim())
                    job = bridge.sourceJobSnapshot()
                }
            }
            if (!notice.isNullOrEmpty()) WindowText(notice!!, accent, 12, lineHeight = 18, modifier = Modifier.padding(bottom = 6.dp))
            if (job.errorKey.isNotEmpty() && !job.running) {
                WindowText(bridge.label(job.errorKey), errorColor, 12, lineHeight = 18, modifier = Modifier.padding(bottom = 6.dp))
            }
        }

        if (sources.isEmpty()) {
            WindowGroup(null, dark) {
                WindowText("尚未导入自定义音源。", ink.copy(alpha = .5f), 13, lineHeight = 19, modifier = Modifier.padding(vertical = 12.dp))
            }
        } else {
            sources.forEach { source ->
                WindowGroup(null, dark) {
                    Column(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                WindowText(source.name, ink, 15, FontWeight.Medium, lineHeight = 21, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                val meta = buildString {
                                    if (source.version.isNotEmpty()) append("v").append(source.version)
                                    if (source.author.isNotEmpty()) { if (isNotEmpty()) append(" · "); append(source.author) }
                                    append(if (isNotEmpty()) " · " else "").append(if (source.enabled) "已启用" else "已停用")
                                }
                                WindowText(meta, ink.copy(alpha = .52f), 12, lineHeight = 17)
                                if (source.platforms.isNotEmpty()) {
                                    WindowText(source.platforms.joinToString("、"), ink.copy(alpha = .4f), 11, lineHeight = 16,
                                        maxLines = 2, overflow = TextOverflow.Ellipsis)
                                }
                            }
                            AppleSwitch(
                                checked = source.enabled,
                                onCheckedChange = { next ->
                                    pending = "enable"
                                    bridge.beginSourceEnable(source.id, next)
                                    job = bridge.sourceJobSnapshot()
                                },
                                enabled = !job.running,
                                modifier = Modifier.semantics { contentDescription = if (source.enabled) "停用 ${source.name}" else "启用 ${source.name}" },
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            TextAction("编辑", accent.copy(alpha = if (job.running) .4f else .88f), enabled = !job.running) {
                                editing = source
                                editUrl = ""
                                deleting = null
                                notice = null
                            }
                            TextAction("删除", errorColor.copy(alpha = if (job.running) .4f else .85f), enabled = !job.running) {
                                deleting = source
                                editing = null
                            }
                        }
                        val target = editing
                        if (target != null && target.id == source.id) {
                            EditField(
                                value = editUrl,
                                onValueChange = { editUrl = it },
                                hint = "粘贴新的音源链接，导入成功后替换这一条",
                                enabled = !job.running,
                                dark = dark,
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                PrimaryAction("替换", !job.running && editUrl.isNotBlank(), accent, dark) {
                                    pending = "replace"
                                    notice = null
                                    bridge.beginSourceReplace(source.id, editUrl.trim())
                                    job = bridge.sourceJobSnapshot()
                                }
                                TextAction("取消", ink.copy(alpha = .5f)) { editing = null; editUrl = "" }
                            }
                        }
                        val doomed = deleting
                        if (doomed != null && doomed.id == source.id) {
                            WindowText("删除后这个音源就没了，需要重新导入。", errorColor.copy(alpha = .85f), 12, lineHeight = 18)
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                PrimaryAction("确认删除", !job.running, errorColor, dark) {
                                    pending = "delete"
                                    bridge.beginSourceRemove(source.id)
                                    deleting = null
                                    job = bridge.sourceJobSnapshot()
                                }
                                TextAction("取消", ink.copy(alpha = .5f)) { deleting = null }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun EditField(value: String, onValueChange: (String) -> Unit, hint: String, enabled: Boolean, dark: Boolean) {
    val ink = sceneInk(dark)
    val accent = MaterialTheme.colorScheme.primary
    Box(
        Modifier.fillMaxWidth()
            .background(ink.copy(alpha = .06f), RoundedCornerShape(12.dp))
            .border(1.dp, accent.copy(alpha = .30f), RoundedCornerShape(12.dp))
            .padding(horizontal = 10.dp, vertical = 8.dp),
    ) {
        if (value.isEmpty()) WindowText(hint, ink.copy(alpha = .35f), 12, lineHeight = 17)
        BasicTextField(
            value = value,
            onValueChange = onValueChange,
            enabled = enabled,
            singleLine = true,
            cursorBrush = SolidColor(accent),
            textStyle = TextStyle(color = ink, fontSize = 12.sp, lineHeight = 17.sp, fontWeight = FontWeight.Medium),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}

@Composable
private fun TextAction(text: String, color: Color, enabled: Boolean = true, onClick: () -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    WindowText(
        text, color, 12, FontWeight.SemiBold, lineHeight = 18,
        modifier = Modifier
            .semantics { contentDescription = text }
            .springPress()
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = 4.dp, vertical = 3.dp),
    )
}

@Composable
private fun PrimaryAction(text: String, enabled: Boolean, accent: Color, dark: Boolean, onClick: () -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    Box(
        Modifier
            .height(34.dp)
            .background(
                if (enabled) accent else accent.copy(alpha = .30f),
                CircleShape,
            )
            .springPress()
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = 18.dp),
        contentAlignment = Alignment.Center,
    ) {
        WindowText(text, if (dark) Color.Black.copy(alpha = .85f) else Color.White, 13, FontWeight.SemiBold, lineHeight = 18)
    }
}
