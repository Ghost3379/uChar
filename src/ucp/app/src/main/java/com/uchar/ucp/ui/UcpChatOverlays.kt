package com.uchar.ucp.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.uchar.ucp.data.UcpApi
import com.uchar.ucp.data.UcpEpisode
import com.uchar.ucp.data.UcpPersona

@Composable
fun CharacterDetailsOverlay(
    gpuName: String,
    title: String,
    avatarUrl: String,
    firstMessage: String,
    memoryText: String,
    messageCount: Int,
    onContinueChatting: () -> Unit,
    onOpenMemoryEditor: () -> Unit,
    onOpenMenu: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(BgObsidian)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(bottom = 96.dp)
        ) {
            // Top Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                IconButton(
                    onClick = onContinueChatting,
                    modifier = Modifier.size(38.dp).clip(CircleShape).background(SurfaceElevated)
                ) {
                    Icon(
                        Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = "Back",
                        tint = TextPrimary,
                        modifier = Modifier.size(20.dp)
                    )
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text("uCp", color = TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    Surface(
                        shape = RoundedCornerShape(18.dp),
                        color = SurfaceElevated,
                        border = BorderStroke(1.dp, BorderSubtle)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                        ) {
                            Icon(
                                Icons.Filled.AutoAwesome,
                                contentDescription = null,
                                tint = AccentBlue,
                                modifier = Modifier.size(13.dp)
                            )
                            Text(gpuName, color = TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                        }
                    }
                }

                IconButton(
                    onClick = onOpenMenu,
                    modifier = Modifier.size(38.dp).clip(CircleShape).background(SurfaceElevated)
                ) {
                    Icon(Icons.Filled.Menu, contentDescription = "Menu", tint = TextPrimary, modifier = Modifier.size(20.dp))
                }
            }

            // Cover Poster Card
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp)
                    .height(340.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .background(Color(0xFF060608))
            ) {
                if (avatarUrl.isNotBlank()) {
                    AsyncImage(
                        model = avatarUrl,
                        contentDescription = title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                } else {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(title.take(2).uppercase(), color = TextMuted, fontSize = 48.sp, fontWeight = FontWeight.Bold)
                    }
                }

                // Bottom gradient scrim
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(Color.Transparent, Color.Transparent, Color(0xCC000000), Color(0xF2000000))
                            )
                        )
                )

                Column(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .fillMaxWidth()
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = title,
                            color = TextPrimary,
                            fontSize = 19.sp,
                            fontWeight = FontWeight.SemiBold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f)
                        )
                        Spacer(Modifier.width(10.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp)
                        ) {
                            Icon(
                                Icons.Filled.ChatBubble,
                                contentDescription = null,
                                tint = TextPrimary,
                                modifier = Modifier.size(14.dp)
                            )
                            Text("$messageCount", color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        }
                    }

                    // Local host pill bar
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(22.dp))
                            .background(Color(0xCC1A1A20))
                            .border(1.dp, Color(0x33FFFFFF), RoundedCornerShape(22.dp))
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Box(
                                modifier = Modifier.size(26.dp).clip(CircleShape).background(SurfaceElevated),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Filled.Memory, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(15.dp))
                            }
                            Text("uChar Local · $gpuName", color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        }
                        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = TextSecondary, modifier = Modifier.size(18.dp))
                    }
                }
            }

            Spacer(Modifier.height(10.dp))
            Text(
                text = "Running 100% privately on your local uChar host. Zero cloud logging, zero ads.",
                color = TextMuted,
                fontSize = 11.sp,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(horizontal = 24.dp)
            )

            // First Message Section
            Spacer(Modifier.height(20.dp))
            Column(modifier = Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("First Message", color = TextPrimary, fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
                Row(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Box(
                        modifier = Modifier.size(34.dp).clip(CircleShape).background(SurfaceElevated),
                        contentAlignment = Alignment.Center
                    ) {
                        if (avatarUrl.isNotBlank()) {
                            AsyncImage(
                                model = avatarUrl,
                                contentDescription = title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        } else {
                            Text(title.take(1).uppercase(), color = TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    Text(
                        text = firstMessage.ifBlank { "No opening message defined." },
                        color = TextPrimary.copy(alpha = 0.9f),
                        fontSize = 14.sp,
                        lineHeight = 20.sp,
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // Memory Section
            Spacer(Modifier.height(22.dp))
            Column(modifier = Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Memory", color = TextPrimary, fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
                Text(
                    text = "Add details your bot should remember and use during conversations, such as bot backstory, personality, likes, fears, or habits.",
                    color = TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 17.sp
                )
                Spacer(Modifier.height(2.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(SurfaceCard)
                        .border(1.dp, BorderSubtle, RoundedCornerShape(16.dp))
                        .clickable { onOpenMemoryEditor() }
                        .padding(16.dp)
                ) {
                    Text(
                        text = memoryText.ifBlank { "Tap to add memory details for $title..." },
                        color = if (memoryText.isBlank()) TextMuted else TextPrimary,
                        fontSize = 14.sp,
                        lineHeight = 20.sp
                    )
                }
            }
        }

        // Floating Bottom White Pill CTA
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color.Transparent, BgObsidian.copy(alpha = 0.95f), BgObsidian)
                    )
                )
                .padding(horizontal = 16.dp, vertical = 14.dp)
        ) {
            Button(
                onClick = onContinueChatting,
                modifier = Modifier.fillMaxWidth().height(52.dp),
                shape = RoundedCornerShape(26.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color.Black)
            ) {
                Text("Continue Chatting", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MemoryAndPersonaOverlay(
    hostUrl: String,
    initialTab: Int, // 0 = Bot Memory, 1 = Persona Switcher
    characterName: String,
    characterAvatarUrl: String,
    memoryText: String,
    episodes: List<UcpEpisode>,
    isConsolidating: Boolean,
    personas: List<UcpPersona>,
    activePersonaId: String,
    activePersonaName: String,
    activePersonaAvatarUrl: String,
    onSaveMemory: (String) -> Unit,
    onConsolidateMemory: () -> Unit,
    onSelectPersona: (UcpPersona) -> Unit,
    onCreatePersona: (name: String, bio: String) -> Unit,
    onUpdatePersona: (personaId: String, name: String, bio: String) -> Unit,
    onBack: () -> Unit
) {
    var selectedTab by remember(initialTab) { mutableIntStateOf(initialTab) }
    var draftMemory by remember(memoryText) { mutableStateOf(memoryText) }
    var isEditingMemory by remember { mutableStateOf(false) }

    var showCreatePersonaDialog by remember { mutableStateOf(false) }
    var editingPersona by remember { mutableStateOf<UcpPersona?>(null) }
    var personaNameDraft by remember { mutableStateOf("") }
    var personaBioDraft by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgObsidian)
            .imePadding()
    ) {
        // Top Bar: Back + centered MEMORY
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 12.dp)
        ) {
            IconButton(
                onClick = {
                    if (isEditingMemory && draftMemory != memoryText) {
                        onSaveMemory(draftMemory)
                    }
                    onBack()
                },
                modifier = Modifier.align(Alignment.CenterStart)
            ) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = TextPrimary)
            }
            Text(
                text = "MEMORY",
                color = TextPrimary,
                fontSize = 18.sp,
                fontWeight = FontWeight.Medium,
                letterSpacing = 1.sp,
                modifier = Modifier.align(Alignment.Center)
            )
        }

        // Dual Pill Tabs: [Character]  [Active Persona]
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 4.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            MemoryPillTab(
                label = characterName,
                avatarUrl = characterAvatarUrl,
                selected = selectedTab == 0,
                modifier = Modifier.weight(1.2f),
                onClick = { selectedTab = 0 }
            )
            MemoryPillTab(
                label = activePersonaName,
                avatarUrl = activePersonaAvatarUrl,
                selected = selectedTab == 1,
                modifier = Modifier.weight(1f),
                onClick = { selectedTab = 1 }
            )
        }

        Spacer(Modifier.height(12.dp))

        if (selectedTab == 0) {
            // TAB 0: BOT MEMORY EDITOR
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text(
                    text = "Add details your bot should remember and use during conversations, such as bot backstory, personality, likes, fears, or habits.",
                    color = TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 17.sp
                )

                // Centered Portrait + Name
                Column(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(92.dp)
                            .clip(RoundedCornerShape(18.dp))
                            .background(SurfaceElevated),
                        contentAlignment = Alignment.Center
                    ) {
                        if (characterAvatarUrl.isNotBlank()) {
                            AsyncImage(
                                model = characterAvatarUrl,
                                contentDescription = characterName,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxSize()
                            )
                        } else {
                            Text(characterName.take(2).uppercase(), color = TextPrimary, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    Text(
                        text = characterName,
                        color = TextPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Medium,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                // Memory Card with Edit/Save & Counter
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(SurfaceCard)
                        .border(1.dp, if (isEditingMemory) TextPrimary.copy(alpha = 0.5f) else BorderSubtle, RoundedCornerShape(16.dp))
                ) {
                    if (isEditingMemory) {
                        TextField(
                            value = draftMemory,
                            onValueChange = { if (it.length <= 2048) draftMemory = it },
                            placeholder = { Text("Write permanent facts, lore, relationships...", color = TextMuted, fontSize = 14.sp) },
                            minLines = 7,
                            colors = TextFieldDefaults.colors(
                                focusedContainerColor = Color.Transparent,
                                unfocusedContainerColor = Color.Transparent,
                                focusedIndicatorColor = Color.Transparent,
                                unfocusedIndicatorColor = Color.Transparent,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            ),
                            modifier = Modifier.fillMaxWidth().padding(4.dp)
                        )
                    } else {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .defaultMinSize(minHeight = 160.dp)
                                .clickable { isEditingMemory = true }
                                .padding(16.dp)
                        ) {
                            Text(
                                text = draftMemory.ifBlank { "No memory pinned yet. Tap Edit or a chip below to add details." },
                                color = if (draftMemory.isBlank()) TextMuted else TextPrimary,
                                fontSize = 14.sp,
                                lineHeight = 21.sp
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.End
                    ) {
                        Text("${draftMemory.length}/2048", color = TextMuted, fontSize = 11.sp)
                    }

                    HorizontalDivider(color = BorderSubtle, thickness = 1.dp)

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                if (isEditingMemory) {
                                    onSaveMemory(draftMemory)
                                    isEditingMemory = false
                                } else {
                                    isEditingMemory = true
                                }
                            }
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.End,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = if (isEditingMemory) Icons.Filled.Check else Icons.Filled.Edit,
                            contentDescription = if (isEditingMemory) "Save" else "Edit",
                            tint = if (isEditingMemory) AccentBlue else TextPrimary,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (isEditingMemory) "Save" else "Edit",
                            color = if (isEditingMemory) AccentBlue else TextPrimary,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }

                // Quick-Insert Memory Chips
                val tags = listOf("Backstory", "Personality", "Likes", "Dislikes", "Fears", "Relationship", "Secrets", "Habits")
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    tags.forEach { tag ->
                        Surface(
                            onClick = {
                                val prefix = if (draftMemory.isBlank()) "$tag: " else "${draftMemory.trimEnd()}\n$tag: "
                                draftMemory = prefix
                                isEditingMemory = true
                            },
                            shape = RoundedCornerShape(20.dp),
                            color = Color.Transparent,
                            border = BorderStroke(1.dp, BorderSubtle)
                        ) {
                            Text(
                                text = "+ $tag",
                                color = TextPrimary,
                                fontSize = 13.sp,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)
                            )
                        }
                    }
                }

                // Tier 3 Auto-Consolidated Brain Chapters
                HorizontalDivider(color = BorderSubtle, thickness = 1.dp)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Long-Term Brain Chapters", color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Text("Auto-archived every 20 turns past active memory.", color = TextMuted, fontSize = 11.sp)
                    }
                    TextButton(onClick = onConsolidateMemory, enabled = !isConsolidating) {
                        Text(
                            if (isConsolidating) "Syncing..." else "Sync Brain",
                            color = AccentBlue,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }

                if (episodes.isEmpty()) {
                    Text(
                        "No chapters archived yet (chats under 56 messages stay fully in active memory).",
                        color = TextMuted,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(bottom = 24.dp)
                    )
                } else {
                    Column(
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.padding(bottom = 24.dp)
                    ) {
                        episodes.forEach { ep ->
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(SurfaceCard)
                                    .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    "Chapter ${ep.chapterIndex}",
                                    color = AccentBlue,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Text(ep.summary, color = TextPrimary, fontSize = 13.sp, lineHeight = 19.sp)
                            }
                        }
                    }
                }
            }
        } else {
            // TAB 1: PERSONA SWITCHER
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 4.dp)
            ) {
                Text(
                    text = "Create or choose a profile so your bot knows who they're talking to. Share your name and description to make the conversation more personal.",
                    color = TextSecondary,
                    fontSize = 12.sp,
                    lineHeight = 17.sp
                )

                Spacer(Modifier.height(16.dp))

                // + Add Persona Row
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable {
                            personaNameDraft = ""
                            personaBioDraft = ""
                            showCreatePersonaDialog = true
                        }
                        .padding(vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(46.dp)
                            .clip(CircleShape)
                            .background(Color(0xFF121216))
                            .border(1.dp, BorderSubtle, CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Filled.Add, contentDescription = "Add Persona", tint = TextPrimary, modifier = Modifier.size(22.dp))
                    }
                    Text("Add Persona", color = TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.Medium)
                }

                HorizontalDivider(color = BorderSubtle.copy(alpha = 0.6f), thickness = 1.dp)

                // Persona List
                personas.forEach { p ->
                    val isSelected = p.id == activePersonaId
                    val pAvatarUrl = UcpApi.resolveMediaUrl(hostUrl, p.avatarPath)

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onSelectPersona(p) }
                            .padding(vertical = 14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        Box(modifier = Modifier.size(48.dp)) {
                            Box(
                                modifier = Modifier
                                    .size(46.dp)
                                    .clip(CircleShape)
                                    .background(Color(0xFF0E0E12))
                                    .border(1.dp, BorderSubtle, CircleShape),
                                contentAlignment = Alignment.Center
                            ) {
                                if (pAvatarUrl.isNotBlank()) {
                                    AsyncImage(
                                        model = pAvatarUrl,
                                        contentDescription = p.name,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier.fillMaxSize()
                                    )
                                } else {
                                    Icon(Icons.Filled.Person, contentDescription = p.name, tint = TextPrimary, modifier = Modifier.size(22.dp))
                                }
                            }
                            if (isSelected) {
                                Box(
                                    modifier = Modifier
                                        .size(18.dp)
                                        .align(Alignment.BottomEnd)
                                        .clip(CircleShape)
                                        .background(AccentRuby),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        Icons.Filled.Check,
                                        contentDescription = "Active",
                                        tint = Color.White,
                                        modifier = Modifier.size(12.dp)
                                    )
                                }
                            }
                        }

                        Column(modifier = Modifier.weight(1f)) {
                            Text(p.name, color = TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.Medium)
                            if (p.bio.isNotBlank()) {
                                Text(
                                    p.bio,
                                    color = TextMuted,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }

                        IconButton(onClick = {
                            editingPersona = p
                            personaNameDraft = p.name
                            personaBioDraft = p.bio
                        }) {
                            Icon(Icons.Filled.Edit, contentDescription = "Edit Persona", tint = TextPrimary, modifier = Modifier.size(18.dp))
                        }
                    }

                    HorizontalDivider(color = BorderSubtle.copy(alpha = 0.45f), thickness = 1.dp)
                }

                Spacer(Modifier.height(24.dp))
            }
        }
    }

    // Create Persona Dialog
    if (showCreatePersonaDialog) {
        AlertDialog(
            onDismissRequest = { showCreatePersonaDialog = false },
            containerColor = SurfaceCard,
            title = { Text("New Persona", color = TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = personaNameDraft,
                        onValueChange = { personaNameDraft = it },
                        label = { Text("Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = personaBioDraft,
                        onValueChange = { personaBioDraft = it },
                        label = { Text("Description / Bio") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (personaNameDraft.isNotBlank()) {
                            onCreatePersona(personaNameDraft.trim(), personaBioDraft.trim())
                            showCreatePersonaDialog = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
                ) { Text("Create") }
            },
            dismissButton = {
                TextButton(onClick = { showCreatePersonaDialog = false }) { Text("Cancel", color = TextSecondary) }
            }
        )
    }

    // Edit Persona Dialog
    editingPersona?.let { target ->
        AlertDialog(
            onDismissRequest = { editingPersona = null },
            containerColor = SurfaceCard,
            title = { Text("Edit Persona", color = TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = personaNameDraft,
                        onValueChange = { personaNameDraft = it },
                        label = { Text("Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = personaBioDraft,
                        onValueChange = { personaBioDraft = it },
                        label = { Text("Description / Bio") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (personaNameDraft.isNotBlank()) {
                            onUpdatePersona(target.id, personaNameDraft.trim(), personaBioDraft.trim())
                            editingPersona = null
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
                ) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { editingPersona = null }) { Text("Cancel", color = TextSecondary) }
            }
        )
    }
}

@Composable
private fun MemoryPillTab(
    label: String,
    avatarUrl: String,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Surface(
        onClick = onClick,
        modifier = modifier.height(46.dp),
        shape = RoundedCornerShape(23.dp),
        color = if (selected) SurfaceCard else Color(0xFF0E0E12),
        border = BorderStroke(1.dp, if (selected) TextPrimary else BorderSubtle)
    ) {
        Row(
            modifier = Modifier.fillMaxSize().padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(
                modifier = Modifier.size(28.dp).clip(CircleShape).background(SurfaceElevated),
                contentAlignment = Alignment.Center
            ) {
                if (avatarUrl.isNotBlank()) {
                    AsyncImage(
                        model = avatarUrl,
                        contentDescription = label,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                } else {
                    Text(label.take(1).uppercase(), color = TextPrimary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                }
            }
            Text(
                text = label,
                color = TextPrimary,
                fontSize = 14.sp,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}
