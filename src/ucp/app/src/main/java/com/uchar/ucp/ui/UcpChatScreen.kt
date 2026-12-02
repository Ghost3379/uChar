package com.uchar.ucp.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.uchar.ucp.data.*
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun UcpChatScreen(
    hostUrl: String,
    gpuName: String,
    conversationId: String,
    title: String,
    avatarUrl: String,
    playerName: String,
    personaAvatarUrl: String,
    onBack: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val listState = rememberLazyListState()

    var messages by remember { mutableStateOf<List<UcpMessage>>(emptyList()) }
    var anchors by remember { mutableStateOf<List<UcpAnchor>>(emptyList()) }
    var inputText by remember { mutableStateOf("") }
    var isStreaming by remember { mutableStateOf(false) }
    var showMenuSheet by remember { mutableStateOf(false) }
    var editingMsg by remember { mutableStateOf<UcpMessage?>(null) }
    var editDraft by remember { mutableStateOf("") }
    var newAnchorDraft by remember { mutableStateOf("") }

    fun loadConversation() {
        scope.launch {
            val detail = UcpApi.getConversation(hostUrl, conversationId)
            if (detail != null) {
                messages = detail.messages
                anchors = detail.anchors
            }
        }
    }

    LaunchedEffect(conversationId) { loadConversation() }

    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.size - 1)
        }
    }

    fun triggerStream(userText: String, regenerate: Boolean) {
        if (isStreaming) return
        isStreaming = true

        if (!regenerate) {
            val tempUser = UcpMessage(-1, "user", playerName, userText, listOf(userText), 0)
            val tempBot = UcpMessage(-2, "character", title, "", listOf(""), 0)
            messages = messages + tempUser + tempBot
        } else if (messages.isNotEmpty() && messages.last().sender != "user") {
            val last = messages.last()
            messages = messages.dropLast(1) + last.copy(content = "")
        }

        scope.launch {
            val sb = StringBuilder()
            UcpApi.streamChat(
                hostUrl = hostUrl,
                convId = conversationId,
                message = userText,
                regenerate = regenerate,
                onToken = { tok ->
                    sb.append(tok)
                    val updatedText = sb.toString()
                    if (messages.isNotEmpty()) {
                        val last = messages.last()
                        messages = messages.dropLast(1) + last.copy(content = updatedText)
                    }
                },
                onReplace = { full ->
                    sb.clear()
                    sb.append(full)
                    if (messages.isNotEmpty()) {
                        val last = messages.last()
                        messages = messages.dropLast(1) + last.copy(content = full)
                    }
                },
                onDone = { _, _, _ ->
                    isStreaming = false
                    loadConversation()
                },
                onError = { err ->
                    isStreaming = false
                    if (messages.isNotEmpty()) {
                        val last = messages.last()
                        messages = messages.dropLast(1) + last.copy(content = "${last.content}\n[$err]")
                    }
                }
            )
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgObsidian)
            .imePadding()
    ) {
        // Top Bar (Chai-style clean header, ZERO ads!)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            IconButton(
                onClick = onBack,
                modifier = Modifier.size(38.dp).clip(CircleShape).background(SurfaceElevated)
            ) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = TextPrimary, modifier = Modifier.size(20.dp))
            }

            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("uCp", color = TextPrimary, fontSize = 17.sp, fontWeight = FontWeight.Bold)
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = SurfaceElevated,
                    border = androidx.compose.foundation.BorderStroke(1.dp, BorderSubtle)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(5.dp)
                    ) {
                        Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(13.dp))
                        Text(gpuName, color = TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    }
                }
            }

            IconButton(
                onClick = { showMenuSheet = true },
                modifier = Modifier.size(38.dp).clip(CircleShape).background(SurfaceElevated)
            ) {
                Icon(Icons.Filled.Menu, contentDescription = "Mind Drawer", tint = TextPrimary, modifier = Modifier.size(20.dp))
            }
        }

        // Character Pill Banner
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 4.dp)
                .clip(RoundedCornerShape(24.dp))
                .background(SurfaceCard)
                .border(1.dp, BorderSubtle, RoundedCornerShape(24.dp))
                .padding(horizontal = 10.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier.size(32.dp).clip(CircleShape).background(SurfaceElevated),
                contentAlignment = Alignment.Center
            ) {
                if (avatarUrl.isNotBlank()) {
                    AsyncImage(model = avatarUrl, contentDescription = title, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                } else {
                    Text(title.take(2).uppercase(), color = TextPrimary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
            Text(title, color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
            Text(playerName, color = TextMuted, fontSize = 11.sp)
        }

        // Messages Stream
        LazyColumn(
            state = listState,
            modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 14.dp),
            contentPadding = PaddingValues(vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            itemsIndexed(messages) { idx, msg ->
                val isUser = msg.sender == "user"
                val isLatestBot = !isUser && idx == messages.lastIndex

                if (isUser) {
                    Column(modifier = Modifier.fillMaxWidth(), horizontalAlignment = Alignment.End) {
                        Box(
                            modifier = Modifier
                                .widthIn(max = 300.dp)
                                .clip(RoundedCornerShape(16.dp, 16.dp, 4.dp, 16.dp))
                                .background(SurfaceElevated)
                                .border(1.dp, BorderSubtle, RoundedCornerShape(16.dp, 16.dp, 4.dp, 16.dp))
                                .padding(horizontal = 14.dp, vertical = 10.dp)
                        ) {
                            Text(
                                text = formatRoleplayAnnotated(msg.content),
                                color = TextPrimary,
                                fontSize = 15.sp,
                                lineHeight = 22.sp
                            )
                        }
                    }
                } else {
                    Column(modifier = Modifier.fillMaxWidth()) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.Top
                        ) {
                            Box(
                                modifier = Modifier.size(34.dp).clip(CircleShape).background(SurfaceElevated),
                                contentAlignment = Alignment.Center
                            ) {
                                if (avatarUrl.isNotBlank()) {
                                    AsyncImage(model = avatarUrl, contentDescription = title, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                                } else {
                                    Text(title.take(1).uppercase(), color = TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                            Text(
                                text = formatRoleplayAnnotated(msg.content.ifBlank { "..." }),
                                color = TextPrimary,
                                fontSize = 15.sp,
                                lineHeight = 22.sp,
                                modifier = Modifier.weight(1f)
                            )
                        }

                        // Chai-style circular action buttons under latest AI reply (Edit, Swipes, Regenerate, Delete)
                        if (isLatestBot && !isStreaming && msg.id > 0) {
                            Spacer(Modifier.height(10.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(start = 44.dp),
                                horizontalArrangement = Arrangement.End,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                if (msg.swipes.size > 1) {
                                    IconButton(
                                        onClick = {
                                            if (msg.swipeIndex > 0) {
                                                scope.launch {
                                                    UcpApi.swipeMessage(hostUrl, msg.id, msg.swipeIndex - 1)
                                                    loadConversation()
                                                }
                                            }
                                        },
                                        enabled = msg.swipeIndex > 0,
                                        modifier = Modifier.size(32.dp)
                                    ) {
                                        Icon(Icons.Filled.ChevronLeft, contentDescription = "Prev", tint = TextSecondary)
                                    }
                                    Text(
                                        "${msg.swipeIndex + 1}/${msg.swipes.size}",
                                        color = TextSecondary,
                                        fontSize = 12.sp
                                    )
                                    IconButton(
                                        onClick = {
                                            if (msg.swipeIndex < msg.swipes.size - 1) {
                                                scope.launch {
                                                    UcpApi.swipeMessage(hostUrl, msg.id, msg.swipeIndex + 1)
                                                    loadConversation()
                                                }
                                            }
                                        },
                                        enabled = msg.swipeIndex < msg.swipes.size - 1,
                                        modifier = Modifier.size(32.dp)
                                    ) {
                                        Icon(Icons.Filled.ChevronRight, contentDescription = "Next", tint = TextSecondary)
                                    }
                                    Spacer(Modifier.width(6.dp))
                                }

                                SmallActionCircle(Icons.Outlined.Edit, "Edit") {
                                    editingMsg = msg
                                    editDraft = msg.content
                                }
                                Spacer(Modifier.width(8.dp))
                                SmallActionCircle(Icons.Filled.Refresh, "Regenerate") {
                                    triggerStream("", regenerate = true)
                                }
                                Spacer(Modifier.width(8.dp))
                                SmallActionCircle(Icons.Outlined.Delete, "Delete") {
                                    scope.launch {
                                        UcpApi.deleteMessage(hostUrl, msg.id)
                                        loadConversation()
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Bottom Pill Input Bar (with Persona Avatar on left!)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(26.dp))
                    .background(SurfaceCard)
                    .border(1.dp, BorderSubtle, RoundedCornerShape(26.dp))
                    .padding(horizontal = 8.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier.size(34.dp).clip(CircleShape).background(SurfaceElevated),
                    contentAlignment = Alignment.Center
                ) {
                    if (personaAvatarUrl.isNotBlank()) {
                        AsyncImage(model = personaAvatarUrl, contentDescription = playerName, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    } else {
                        Text(playerName.take(1).uppercase(), color = TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
                TextField(
                    value = inputText,
                    onValueChange = { inputText = it },
                    placeholder = { Text("Type a message...", color = TextMuted, fontSize = 14.sp) },
                    maxLines = 4,
                    colors = TextFieldDefaults.colors(
                        focusedContainerColor = Color.Transparent,
                        unfocusedContainerColor = Color.Transparent,
                        focusedIndicatorColor = Color.Transparent,
                        unfocusedIndicatorColor = Color.Transparent,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary
                    ),
                    modifier = Modifier.weight(1f)
                )
            }

            IconButton(
                onClick = {
                    val trimmed = inputText.trim()
                    if (trimmed.isNotEmpty() && !isStreaming) {
                        inputText = ""
                        triggerStream(trimmed, regenerate = false)
                    }
                },
                enabled = inputText.isNotBlank() && !isStreaming,
                modifier = Modifier.size(46.dp).clip(CircleShape).background(SurfaceElevated).border(1.dp, BorderSubtle, CircleShape)
            ) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = if (inputText.isNotBlank()) AccentBlue else TextMuted, modifier = Modifier.size(20.dp))
            }
        }
    }

    // Slide-Up Mind Drawer Bottom Sheet (replaces Chai's "My Tasks / Pieces" sheet!)
    if (showMenuSheet) {
        ModalBottomSheet(
            onDismissRequest = { showMenuSheet = false },
            containerColor = Color(0xFF141418)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 32.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Mind Drawer · Tier 1 Memory", color = TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                Text("Permanent facts always injected into $title's brain.", color = TextSecondary, fontSize = 12.sp)

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = newAnchorDraft,
                        onValueChange = { newAnchorDraft = it },
                        placeholder = { Text("Pin permanent fact...", fontSize = 13.sp) },
                        singleLine = true,
                        modifier = Modifier.weight(1f)
                    )
                    Button(
                        onClick = {
                            val fact = newAnchorDraft.trim()
                            if (fact.isNotEmpty()) {
                                scope.launch {
                                    UcpApi.addAnchor(hostUrl, conversationId, fact)
                                    newAnchorDraft = ""
                                    loadConversation()
                                }
                            }
                        },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
                    ) {
                        Text("Pin", fontWeight = FontWeight.SemiBold)
                    }
                }

                if (anchors.isEmpty()) {
                    Text("No pinned anchors yet.", color = TextMuted, fontSize = 13.sp)
                } else {
                    anchors.forEach { a ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(SurfaceElevated)
                                .padding(horizontal = 12.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(a.fact, color = TextPrimary, fontSize = 13.sp, modifier = Modifier.weight(1f))
                            IconButton(onClick = {
                                scope.launch {
                                    UcpApi.deleteAnchor(hostUrl, a.id)
                                    loadConversation()
                                }
                            }) {
                                Icon(Icons.Outlined.Delete, contentDescription = "Delete", tint = TextMuted, modifier = Modifier.size(18.dp))
                            }
                        }
                    }
                }
            }
        }
    }

    // Inline Edit Dialog
    editingMsg?.let { target ->
        AlertDialog(
            onDismissRequest = { editingMsg = null },
            containerColor = SurfaceCard,
            title = { Text("Edit Message", color = TextPrimary) },
            text = {
                OutlinedTextField(
                    value = editDraft,
                    onValueChange = { editDraft = it },
                    minLines = 4,
                    modifier = Modifier.fillMaxWidth()
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        val updated = editDraft.trim()
                        if (updated.isNotEmpty()) {
                            scope.launch {
                                UcpApi.editMessage(hostUrl, target.id, updated)
                                editingMsg = null
                                loadConversation()
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { editingMsg = null }) { Text("Cancel", color = TextSecondary) }
            }
        )
    }
}

@Composable
private fun SmallActionCircle(icon: androidx.compose.ui.graphics.vector.ImageVector, desc: String, onClick: () -> Unit) {
    IconButton(
        onClick = onClick,
        modifier = Modifier
            .size(34.dp)
            .clip(CircleShape)
            .background(SurfaceCard)
            .border(1.dp, BorderSubtle, CircleShape)
    ) {
        Icon(icon, contentDescription = desc, tint = TextSecondary, modifier = Modifier.size(16.dp))
    }
}

private fun formatRoleplayAnnotated(text: String): AnnotatedString = buildAnnotatedString {
    val regex = Regex("""(\*[^*\n]+\*|\[[^\[\]\n]+\])""")
    var lastIdx = 0
    for (match in regex.findAll(text)) {
        if (match.range.first > lastIdx) {
            append(text.substring(lastIdx, match.range.first))
        }
        val token = match.value
        if (token.startsWith("*") && token.endsWith("*")) {
            pushStyle(SpanStyle(fontStyle = FontStyle.Italic, color = TextSecondary))
            append(token.substring(1, token.length - 1))
            pop()
        } else if (token.startsWith("[") && token.endsWith("]")) {
            pushStyle(SpanStyle(color = AccentBlue, fontWeight = FontWeight.Medium))
            append(token)
            pop()
        } else {
            append(token)
        }
        lastIdx = match.range.last + 1
    }
    if (lastIdx < text.length) {
        append(text.substring(lastIdx))
    }
}
