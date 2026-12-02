package com.uchar.ucp.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.uchar.ucp.data.*
import kotlinx.coroutines.launch

val BgObsidian = Color(0xFF0B0B0D)
val SurfaceCard = Color(0xFF16161B)
val SurfaceElevated = Color(0xFF1F1F26)
val BorderSubtle = Color(0xFF282832)
val TextPrimary = Color(0xFFF8FAFC)
val TextSecondary = Color(0xFF94A3B8)
val TextMuted = Color(0xFF64748B)
val AccentBlue = Color(0xFF38BDF8)
val AccentRuby = Color(0xFFF43F5E)

@Composable
fun UcpMainShell(
    hostUrl: String,
    hostName: String,
    gpuName: String,
    vramUsedMb: Int,
    vramTotalMb: Int,
    onOpenChat: (convId: String, title: String, avatarUrl: String, playerName: String, personaAvatarUrl: String) -> Unit,
    onUnpair: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var activeTab by remember { mutableIntStateOf(0) } // 0=Home, 1=Discover, 2=Create, 3=Chats, 4=Profile

    var characters by remember { mutableStateOf<List<UcpCharacter>>(emptyList()) }
    var worlds by remember { mutableStateOf<List<UcpWorld>>(emptyList()) }
    var personas by remember { mutableStateOf<List<UcpPersona>>(emptyList()) }
    var conversations by remember { mutableStateOf<List<UcpConversation>>(emptyList()) }
    var activePersona by remember { mutableStateOf<UcpPersona?>(null) }
    var showSovereignModal by remember { mutableStateOf(false) }

    fun refreshAll() {
        scope.launch {
            characters = UcpApi.listCharacters(hostUrl)
            worlds = UcpApi.listWorlds(hostUrl)
            personas = UcpApi.listPersonas(hostUrl)
            conversations = UcpApi.listConversations(hostUrl)
            if (activePersona == null) {
                activePersona = personas.firstOrNull { it.isDefault } ?: personas.firstOrNull()
            }
        }
    }

    LaunchedEffect(hostUrl) { refreshAll() }

    fun launchEntity(mode: String, id: String, name: String, avatarPath: String) {
        scope.launch {
            val persona = activePersona ?: personas.firstOrNull()
            val existing = conversations.firstOrNull {
                (mode == "character" && it.characterId == id) || (mode == "world" && it.worldId == id)
            }
            val convId = existing?.id ?: UcpApi.createConversation(
                hostUrl = hostUrl,
                mode = mode,
                characterId = if (mode == "character") id else null,
                worldId = if (mode == "world") id else null,
                personaId = persona?.id,
                title = name
            )
            if (!convId.isNullOrBlank()) {
                onOpenChat(
                    convId,
                    name,
                    UcpApi.resolveMediaUrl(hostUrl, avatarPath),
                    persona?.name ?: "Player",
                    UcpApi.resolveMediaUrl(hostUrl, persona?.avatarPath)
                )
            }
        }
    }

    Scaffold(
        containerColor = BgObsidian,
        bottomBar = {
            NavigationBar(
                containerColor = Color(0xFF0E0E12),
                tonalElevation = 0.dp,
                modifier = Modifier.height(66.dp)
            ) {
                val items = listOf(
                    Triple(0, Icons.Filled.AutoAwesome, "Library"),
                    Triple(1, Icons.Filled.Search, "Discover"),
                    Triple(2, Icons.Outlined.AddCircleOutline, "Create"),
                    Triple(3, Icons.Filled.ChatBubble, "Chats"),
                    Triple(4, Icons.Outlined.AccountCircle, "Profile")
                )
                items.forEach { (idx, icon, label) ->
                    val selected = activeTab == idx
                    NavigationBarItem(
                        selected = selected,
                        onClick = {
                            activeTab = idx
                            if (idx == 0 || idx == 3 || idx == 4) refreshAll()
                        },
                        icon = {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = label,
                                    tint = if (selected) TextPrimary else TextMuted,
                                    modifier = Modifier.size(25.dp)
                                )
                                Spacer(Modifier.height(4.dp))
                                Box(
                                    modifier = Modifier
                                        .width(20.dp)
                                        .height(2.dp)
                                        .background(if (selected) TextPrimary else Color.Transparent, RoundedCornerShape(1.dp))
                                )
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(indicatorColor = Color.Transparent)
                    )
                }
            }
        }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(BgObsidian)
        ) {
            when (activeTab) {
                0 -> LibraryTab(
                    hostUrl = hostUrl,
                    gpuName = gpuName,
                    characters = characters,
                    worlds = worlds,
                    onTapCharacter = { c -> launchEntity("character", c.id, c.name, c.avatarPath) },
                    onTapWorld = { w -> launchEntity("world", w.id, w.name, w.bannerPath) },
                    onOpenSovereign = { showSovereignModal = true }
                )
                1 -> DiscoverTab(
                    hostUrl = hostUrl,
                    onImported = { refreshAll() }
                )
                2 -> CreateTab(
                    hostUrl = hostUrl,
                    onCreated = {
                        refreshAll()
                        activeTab = 0
                    }
                )
                3 -> ChatsTab(
                    hostUrl = hostUrl,
                    conversations = conversations,
                    characters = characters,
                    worlds = worlds,
                    activePersona = activePersona,
                    onOpenConv = { conv, avatarUrl ->
                        onOpenChat(
                            conv.id,
                            conv.title,
                            avatarUrl,
                            conv.playerName.ifBlank { activePersona?.name ?: "Player" },
                            UcpApi.resolveMediaUrl(hostUrl, activePersona?.avatarPath)
                        )
                    },
                    onDeleteConv = { cid ->
                        scope.launch {
                            UcpApi.deleteConversation(hostUrl, cid)
                            refreshAll()
                        }
                    }
                )
                4 -> ProfileTab(
                    hostUrl = hostUrl,
                    hostName = hostName,
                    gpuName = gpuName,
                    vramUsedMb = vramUsedMb,
                    vramTotalMb = vramTotalMb,
                    personas = personas,
                    activePersona = activePersona,
                    onSelectPersona = { activePersona = it },
                    onOpenSovereign = { showSovereignModal = true },
                    onUnpair = onUnpair
                )
            }
        }
    }

    if (showSovereignModal) {
        SovereignParodyDialog(
            gpuName = gpuName,
            onDismiss = { showSovereignModal = false }
        )
    }
}

@Composable
private fun LibraryTab(
    hostUrl: String,
    gpuName: String,
    characters: List<UcpCharacter>,
    worlds: List<UcpWorld>,
    onTapCharacter: (UcpCharacter) -> Unit,
    onTapWorld: (UcpWorld) -> Unit,
    onOpenSovereign: () -> Unit
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp),
        contentPadding = PaddingValues(top = 14.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("uCp", color = TextPrimary, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                Surface(
                    onClick = onOpenSovereign,
                    shape = RoundedCornerShape(20.dp),
                    color = SurfaceElevated,
                    border = androidx.compose.foundation.BorderStroke(1.dp, BorderSubtle)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Box(Modifier.size(7.dp).background(Color(0xFF10B981), CircleShape))
                        Text("$gpuName · \$0", color = TextPrimary, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    }
                }
            }
        }

        // Instagram-style horizontal Stories strip of your installed bots & worlds
        if (characters.isNotEmpty() || worlds.isNotEmpty()) {
            item {
                Text("Your Library", color = TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(10.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    items(worlds) { w ->
                        StoryBubble(
                            name = w.name,
                            imageUrl = UcpApi.resolveMediaUrl(hostUrl, w.bannerPath),
                            ringColor = Color(0xFFF59E0B),
                            onClick = { onTapWorld(w) }
                        )
                    }
                    items(characters) { c ->
                        StoryBubble(
                            name = c.name,
                            imageUrl = UcpApi.resolveMediaUrl(hostUrl, c.avatarPath),
                            ringColor = AccentBlue,
                            onClick = { onTapCharacter(c) }
                        )
                    }
                }
            }
        }

        if (characters.isEmpty() && worlds.isEmpty()) {
            item {
                Box(
                    modifier = Modifier.fillMaxWidth().padding(vertical = 48.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        "No characters yet. Open Discover or Create below.",
                        color = TextSecondary,
                        fontSize = 14.sp
                    )
                }
            }
        }

        items(worlds) { w ->
            LibraryRowCard(
                title = w.name,
                subtitle = w.description,
                badge = "WORLD",
                imageUrl = UcpApi.resolveMediaUrl(hostUrl, w.bannerPath),
                onClick = { onTapWorld(w) }
            )
        }

        items(characters) { c ->
            LibraryRowCard(
                title = c.name,
                subtitle = c.traits.ifBlank { c.systemPrompt },
                badge = "CHARACTER",
                imageUrl = UcpApi.resolveMediaUrl(hostUrl, c.avatarPath),
                onClick = { onTapCharacter(c) }
            )
        }
    }
}

@Composable
private fun StoryBubble(name: String, imageUrl: String, ringColor: Color, onClick: () -> Unit) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.width(68.dp).clickable { onClick() }
    ) {
        Box(
            modifier = Modifier
                .size(62.dp)
                .border(2.dp, ringColor, CircleShape)
                .padding(3.dp)
                .clip(CircleShape)
                .background(SurfaceElevated),
            contentAlignment = Alignment.Center
        ) {
            if (imageUrl.isNotBlank()) {
                AsyncImage(
                    model = imageUrl,
                    contentDescription = name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            } else {
                Text(name.take(2).uppercase(), color = TextPrimary, fontWeight = FontWeight.Bold)
            }
        }
        Spacer(Modifier.height(5.dp))
        Text(name, color = TextPrimary, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun LibraryRowCard(
    title: String,
    subtitle: String,
    badge: String,
    imageUrl: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(SurfaceCard)
            .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
            .clickable { onClick() }
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Box(
            modifier = Modifier.size(56.dp).clip(CircleShape).background(SurfaceElevated),
            contentAlignment = Alignment.Center
        ) {
            if (imageUrl.isNotBlank()) {
                AsyncImage(
                    model = imageUrl,
                    contentDescription = title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            } else {
                Text(title.take(2).uppercase(), color = TextPrimary, fontWeight = FontWeight.Bold)
            }
        }
        Column(modifier = Modifier.weight(1f)) {
            Text(badge, color = AccentBlue, fontSize = 10.sp, fontWeight = FontWeight.SemiBold, letterSpacing = 0.8.sp)
            Text(title, color = TextPrimary, fontSize = 16.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(subtitle, color = TextSecondary, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = TextMuted)
    }
}

@Composable
private fun DiscoverTab(hostUrl: String, onImported: () -> Unit) {
    val scope = rememberCoroutineScope()
    var query by remember { mutableStateOf("") }
    var nsfw by remember { mutableStateOf(false) }
    var items by remember { mutableStateOf<List<UcpStoreItem>>(emptyList()) }
    var loading by remember { mutableStateOf(false) }
    var importingId by remember { mutableStateOf<String?>(null) }
    var statusText by remember { mutableStateOf("") }

    fun doSearch() {
        scope.launch {
            loading = true
            statusText = ""
            items = UcpApi.searchStore(hostUrl, query, nsfw)
            loading = false
        }
    }

    LaunchedEffect(Unit) { doSearch() }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(14.dp))
        Text("uCp Discover", color = TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(10.dp))

        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search chub.ai...", color = TextMuted, fontSize = 14.sp) },
                singleLine = true,
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier.weight(1f),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = SurfaceCard,
                    unfocusedContainerColor = SurfaceCard,
                    focusedBorderColor = AccentBlue,
                    unfocusedBorderColor = BorderSubtle,
                    focusedTextColor = TextPrimary,
                    unfocusedTextColor = TextPrimary
                )
            )
            Button(
                onClick = { doSearch() },
                shape = RoundedCornerShape(20.dp),
                colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
            ) {
                Text("Go", fontWeight = FontWeight.SemiBold)
            }
        }

        Spacer(Modifier.height(8.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                if (statusText.isNotBlank()) statusText else "Zero ads · Direct PNG cards from chub.ai",
                color = TextSecondary,
                fontSize = 12.sp
            )
            FilterChip(
                selected = nsfw,
                onClick = {
                    nsfw = !nsfw
                    doSearch()
                },
                label = { Text(if (nsfw) "NSFW On" else "SFW Only", fontSize = 11.sp) }
            )
        }

        if (loading) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = AccentBlue)
            }
        } else {
            LazyColumn(
                contentPadding = PaddingValues(vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(items) { item ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(SurfaceCard)
                            .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        AsyncImage(
                            model = item.avatarUrl,
                            contentDescription = item.name,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.size(58.dp).clip(CircleShape).background(SurfaceElevated)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.name, color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("by ${item.author} · ${item.tokens} tok", color = TextMuted, fontSize = 11.sp)
                            Text(item.tagline, color = TextSecondary, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                        Button(
                            onClick = {
                                scope.launch {
                                    importingId = item.id
                                    val ok = UcpApi.importStoreItem(hostUrl, item)
                                    importingId = null
                                    statusText = if (ok) "Added ${item.name} to your library" else "Import failed"
                                    if (ok) onImported()
                                }
                            },
                            enabled = importingId == null,
                            shape = RoundedCornerShape(10.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
                        ) {
                            Text(if (importingId == item.id) "..." else "Add", fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CreateTab(hostUrl: String, onCreated: () -> Unit) {
    val scope = rememberCoroutineScope()
    var isWorld by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var field2 by remember { mutableStateOf("") }
    var prompt by remember { mutableStateOf("") }
    var extra by remember { mutableStateOf("") }
    var firstMes by remember { mutableStateOf("") }
    var saving by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Creator Studio", color = TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.Bold)
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            FilterChip(selected = !isWorld, onClick = { isWorld = false }, label = { Text("Character") })
            FilterChip(selected = isWorld, onClick = { isWorld = true }, label = { Text("Freeroam World") })
        }

        OutlinedTextField(
            value = name, onValueChange = { name = it },
            label = { Text(if (isWorld) "World Name" else "Character Name") },
            singleLine = true, modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = field2, onValueChange = { field2 = it },
            label = { Text(if (isWorld) "World Description" else "Personality Traits") },
            modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = prompt, onValueChange = { prompt = it },
            label = { Text(if (isWorld) "Narrator / GM Prompt" else "System Prompt") },
            minLines = 3, modifier = Modifier.fillMaxWidth()
        )
        OutlinedTextField(
            value = extra, onValueChange = { extra = it },
            label = { Text(if (isWorld) "World Rules & Laws" else "Starting Scenario (Optional)") },
            minLines = 2, modifier = Modifier.fillMaxWidth()
        )
        if (!isWorld) {
            OutlinedTextField(
                value = firstMes, onValueChange = { firstMes = it },
                label = { Text("First Message (supports {{user}})") },
                minLines = 2, modifier = Modifier.fillMaxWidth()
            )
        }

        Button(
            onClick = {
                if (name.isBlank() || saving) return@Button
                scope.launch {
                    saving = true
                    val ok = if (isWorld) {
                        UcpApi.createWorld(hostUrl, name.trim(), field2.trim(), prompt.trim(), extra.trim())
                    } else {
                        UcpApi.createCharacter(hostUrl, name.trim(), field2.trim(), prompt.trim(), extra.trim(), firstMes.trim())
                    }
                    saving = false
                    if (ok) {
                        name = ""; field2 = ""; prompt = ""; extra = ""; firstMes = ""
                        onCreated()
                    }
                }
            },
            enabled = name.isNotBlank() && !saving,
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
        ) {
            Text(if (saving) "Saving..." else "Create on uChar Host", fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun ChatsTab(
    hostUrl: String,
    conversations: List<UcpConversation>,
    characters: List<UcpCharacter>,
    worlds: List<UcpWorld>,
    activePersona: UcpPersona?,
    onOpenConv: (UcpConversation, String) -> Unit,
    onDeleteConv: (String) -> Unit
) {
    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(14.dp))
        Text("CHATS", color = TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Text("Messages stored forever on your U:\\ drive", color = TextMuted, fontSize = 12.sp)
        Spacer(Modifier.height(14.dp))

        if (conversations.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("No active chats yet. Tap a character in Library to start.", color = TextSecondary, fontSize = 14.sp)
            }
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(conversations) { conv ->
                    val charObj = characters.firstOrNull { it.id == conv.characterId }
                    val worldObj = worlds.firstOrNull { it.id == conv.worldId }
                    val avatarPath = charObj?.avatarPath ?: worldObj?.bannerPath ?: ""
                    val avatarUrl = UcpApi.resolveMediaUrl(hostUrl, avatarPath)

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(SurfaceCard)
                            .clickable { onOpenConv(conv, avatarUrl) }
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        Box(
                            modifier = Modifier.size(48.dp).clip(CircleShape).background(SurfaceElevated),
                            contentAlignment = Alignment.Center
                        ) {
                            if (avatarUrl.isNotBlank()) {
                                AsyncImage(
                                    model = avatarUrl,
                                    contentDescription = conv.title,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize()
                                )
                            } else {
                                Text(conv.title.take(2).uppercase(), color = TextPrimary, fontWeight = FontWeight.Bold)
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(conv.title, color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(
                                "${conv.playerName} · ${conv.messageCount} msgs",
                                color = TextMuted, fontSize = 11.sp
                            )
                            if (conv.lastMessage.isNotBlank()) {
                                Text(conv.lastMessage, color = TextSecondary, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                        }
                        IconButton(onClick = { onDeleteConv(conv.id) }) {
                            Icon(Icons.Outlined.Delete, contentDescription = "Delete", tint = TextMuted, modifier = Modifier.size(20.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ProfileTab(
    hostUrl: String,
    hostName: String,
    gpuName: String,
    vramUsedMb: Int,
    vramTotalMb: Int,
    personas: List<UcpPersona>,
    activePersona: UcpPersona?,
    onSelectPersona: (UcpPersona) -> Unit,
    onOpenSovereign: () -> Unit,
    onUnpair: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Profile & Host", color = TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.Bold)

        // Sovereign Tier Parody Banner
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(Brush.linearGradient(listOf(Color(0xFF2B121D), Color(0xFF16161B))))
                .border(1.dp, AccentRuby.copy(alpha = 0.5f), RoundedCornerShape(16.dp))
                .clickable { onOpenSovereign() }
                .padding(16.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                Column {
                    Text("uCp Sovereign · Active", color = AccentRuby, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    Text("CHF 0.00 / forever", color = TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    Text("Zero ads · Unlimited messages · $gpuName", color = TextSecondary, fontSize = 12.sp)
                }
                Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = TextSecondary)
            }
        }

        Text("Active Persona", color = TextSecondary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
        personas.forEach { p ->
            val selected = activePersona?.id == p.id
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(SurfaceCard)
                    .border(1.dp, if (selected) AccentBlue else BorderSubtle, RoundedCornerShape(12.dp))
                    .clickable { onSelectPersona(p) }
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier.size(40.dp).clip(CircleShape).background(SurfaceElevated),
                    contentAlignment = Alignment.Center
                ) {
                    val url = UcpApi.resolveMediaUrl(hostUrl, p.avatarPath)
                    if (url.isNotBlank()) {
                        AsyncImage(model = url, contentDescription = p.name, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    } else {
                        Text(p.name.take(2).uppercase(), color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    }
                }
                Text(p.name, color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Medium, modifier = Modifier.weight(1f))
                if (selected) {
                    Text("Active", color = AccentBlue, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }

        Spacer(Modifier.height(6.dp))
        Text("Connected Host", color = TextSecondary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(SurfaceCard)
                .border(1.dp, BorderSubtle, RoundedCornerShape(12.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(hostName, color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
            Text(hostUrl, color = TextSecondary, fontSize = 12.sp)
            Text("$gpuName · $vramUsedMb / $vramTotalMb MB VRAM", color = TextMuted, fontSize = 12.sp)
            Spacer(Modifier.height(6.dp))
            OutlinedButton(onClick = onUnpair, shape = RoundedCornerShape(10.dp)) {
                Text("Unpair / Switch Host", color = AccentRuby)
            }
        }
    }
}
