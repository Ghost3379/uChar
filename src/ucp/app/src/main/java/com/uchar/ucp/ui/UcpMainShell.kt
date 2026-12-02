package com.uchar.ucp.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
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
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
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

private data class LaunchEntityTarget(
    val mode: String,
    val id: String,
    val name: String,
    val avatarPath: String
)

private data class DeleteEntityTarget(
    val mode: String,
    val id: String,
    val name: String
)

@OptIn(ExperimentalMaterial3Api::class)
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
    var activeTab by remember { mutableIntStateOf(0) } // 0=Discover, 1=Create, 2=Chats, 3=Profile

    var characters by remember { mutableStateOf<List<UcpCharacter>>(emptyList()) }
    var worlds by remember { mutableStateOf<List<UcpWorld>>(emptyList()) }
    var personas by remember { mutableStateOf<List<UcpPersona>>(emptyList()) }
    var conversations by remember { mutableStateOf<List<UcpConversation>>(emptyList()) }
    var activePersona by remember { mutableStateOf<UcpPersona?>(null) }
    var sysSettings by remember { mutableStateOf(UcpSystemSettings()) }

    var showSovereignModal by remember { mutableStateOf(false) }
    var launchTarget by remember { mutableStateOf<LaunchEntityTarget?>(null) }
    var deleteEntityTarget by remember { mutableStateOf<DeleteEntityTarget?>(null) }

    fun refreshAll() {
        scope.launch {
            characters = UcpApi.listCharacters(hostUrl)
            worlds = UcpApi.listWorlds(hostUrl)
            personas = UcpApi.listPersonas(hostUrl)
            conversations = UcpApi.listConversations(hostUrl)
            sysSettings = UcpApi.getSystemSettings(hostUrl)
            if (activePersona == null || personas.none { it.id == activePersona?.id }) {
                activePersona = personas.firstOrNull { it.isDefault } ?: personas.firstOrNull()
            } else {
                activePersona = personas.firstOrNull { it.id == activePersona?.id }
            }
        }
    }

    LaunchedEffect(hostUrl) { refreshAll() }

    fun startNewChatWithPersona(target: LaunchEntityTarget, persona: UcpPersona?) {
        scope.launch {
            val convId = UcpApi.createConversation(
                hostUrl = hostUrl,
                mode = target.mode,
                characterId = if (target.mode == "character") target.id else null,
                worldId = if (target.mode == "world") target.id else null,
                personaId = persona?.id,
                title = target.name
            )
            if (!convId.isNullOrBlank()) {
                launchTarget = null
                onOpenChat(
                    convId,
                    target.name,
                    UcpApi.resolveMediaUrl(hostUrl, target.avatarPath),
                    persona?.name ?: "Player",
                    UcpApi.resolveMediaUrl(hostUrl, persona?.avatarPath)
                )
            }
        }
    }

    fun onTapInstalledEntity(mode: String, id: String, name: String, avatarPath: String) {
        val target = LaunchEntityTarget(mode, id, name, avatarPath)
        val existingForEntity = conversations.filter {
            (mode == "character" && it.characterId == id) || (mode == "world" && it.worldId == id)
        }
        if (existingForEntity.isEmpty()) {
            startNewChatWithPersona(target, activePersona ?: personas.firstOrNull())
        } else {
            // Let user resume an existing chat OR start a new chat with any persona
            launchTarget = target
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
                    Triple(0, Icons.Filled.Search, "Discover"),
                    Triple(1, Icons.Outlined.AddCircleOutline, "Create"),
                    Triple(2, Icons.Filled.ChatBubble, "Chats"),
                    Triple(3, Icons.Outlined.AccountCircle, "Profile")
                )
                items.forEach { (idx, icon, label) ->
                    val selected = activeTab == idx
                    NavigationBarItem(
                        selected = selected,
                        onClick = {
                            activeTab = idx
                            if (idx == 0 || idx == 2 || idx == 3) refreshAll()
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
                0 -> DiscoverTab(
                    hostUrl = hostUrl,
                    gpuName = gpuName,
                    sysSettings = sysSettings,
                    characters = characters,
                    worlds = worlds,
                    onUpdateSearchSettings = { sources, mode ->
                        sysSettings = sysSettings.copy(searchSources = sources, searchMode = mode)
                        scope.launch { UcpApi.updateSystemSettings(hostUrl, searchSources = sources, searchMode = mode) }
                    },
                    onTapCharacter = { c -> onTapInstalledEntity("character", c.id, c.name, c.avatarPath) },
                    onTapWorld = { w -> onTapInstalledEntity("world", w.id, w.name, w.bannerPath) },
                    onDeleteCharacter = { c -> deleteEntityTarget = DeleteEntityTarget("character", c.id, c.name) },
                    onDeleteWorld = { w -> deleteEntityTarget = DeleteEntityTarget("world", w.id, w.name) },
                    onOpenSovereign = { showSovereignModal = true },
                    onImported = { refreshAll() }
                )
                1 -> CreateTab(
                    hostUrl = hostUrl,
                    onCreated = {
                        refreshAll()
                        activeTab = 0
                    }
                )
                2 -> ChatsTab(
                    hostUrl = hostUrl,
                    conversations = conversations,
                    characters = characters,
                    worlds = worlds,
                    personas = personas,
                    activePersona = activePersona,
                    onOpenConv = { conv, avatarUrl, personaAvatarUrl ->
                        onOpenChat(
                            conv.id,
                            conv.title,
                            avatarUrl,
                            conv.playerName.ifBlank { activePersona?.name ?: "Player" },
                            personaAvatarUrl
                        )
                    },
                    onDeleteConv = { cid ->
                        scope.launch {
                            UcpApi.deleteConversation(hostUrl, cid)
                            refreshAll()
                        }
                    }
                )
                3 -> ProfileTab(
                    hostUrl = hostUrl,
                    hostName = hostName,
                    gpuName = gpuName,
                    vramUsedMb = vramUsedMb,
                    vramTotalMb = vramTotalMb,
                    sysSettings = sysSettings,
                    personas = personas,
                    activePersona = activePersona,
                    onToggleNsfw = { next ->
                        sysSettings = sysSettings.copy(nsfwEnabled = next)
                        scope.launch { UcpApi.updateSystemSettings(hostUrl, nsfwEnabled = next) }
                    },
                    onUpdateSearchSettings = { sources, mode ->
                        sysSettings = sysSettings.copy(searchSources = sources, searchMode = mode)
                        scope.launch { UcpApi.updateSystemSettings(hostUrl, searchSources = sources, searchMode = mode) }
                    },
                    onUpdateChatSettings = { maxTok, temp ->
                        sysSettings = sysSettings.copy(maxTokens = maxTok, temperature = temp)
                        scope.launch { UcpApi.updateSystemSettings(hostUrl, maxTokens = maxTok, temperature = temp) }
                    },
                    onSelectPersona = { activePersona = it },
                    onCreatePersona = { name, bio ->
                        scope.launch {
                            if (UcpApi.createPersona(hostUrl, name, bio)) refreshAll()
                        }
                    },
                    onUpdatePersona = { id, name, bio ->
                        scope.launch {
                            if (UcpApi.updatePersona(hostUrl, id, name, bio)) refreshAll()
                        }
                    },
                    onDeletePersona = { id ->
                        scope.launch {
                            if (UcpApi.deletePersona(hostUrl, id)) refreshAll()
                        }
                    },
                    onOpenSovereign = { showSovereignModal = true },
                    onUnpair = onUnpair
                )
            }
        }
    }

    // Session & Persona Picker Sheet (when tapping a character that already has active chats)
    launchTarget?.let { target ->
        val existingConvs = conversations.filter {
            (target.mode == "character" && it.characterId == target.id) || (target.mode == "world" && it.worldId == target.id)
        }
        val avatarUrl = UcpApi.resolveMediaUrl(hostUrl, target.avatarPath)

        ModalBottomSheet(
            onDismissRequest = { launchTarget = null },
            containerColor = Color(0xFF141418)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 18.dp)
                    .padding(bottom = 32.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Box(
                        modifier = Modifier.size(44.dp).clip(CircleShape).background(SurfaceElevated),
                        contentAlignment = Alignment.Center
                    ) {
                        if (avatarUrl.isNotBlank()) {
                            AsyncImage(model = avatarUrl, contentDescription = target.name, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                        } else {
                            Text(target.name.take(2).uppercase(), color = TextPrimary, fontWeight = FontWeight.Bold)
                        }
                    }
                    Column {
                        Text(target.name, color = TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                        Text("Resume a chat or start fresh with any persona", color = TextSecondary, fontSize = 12.sp)
                    }
                }

                Text("Existing Chats", color = TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                existingConvs.forEach { conv ->
                    val pObj = personas.firstOrNull { it.name.equals(conv.playerName, ignoreCase = true) }
                    val pAvatarUrl = UcpApi.resolveMediaUrl(hostUrl, pObj?.avatarPath)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(SurfaceElevated)
                            .clickable {
                                launchTarget = null
                                onOpenChat(
                                    conv.id,
                                    conv.title,
                                    avatarUrl,
                                    conv.playerName.ifBlank { activePersona?.name ?: "Player" },
                                    pAvatarUrl
                                )
                            }
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier.size(32.dp).clip(CircleShape).background(SurfaceCard),
                            contentAlignment = Alignment.Center
                        ) {
                            if (pAvatarUrl.isNotBlank()) {
                                AsyncImage(model = pAvatarUrl, contentDescription = conv.playerName, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                            } else {
                                Text(conv.playerName.take(1).uppercase(), color = TextPrimary, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text("as ${conv.playerName} · ${conv.messageCount} msgs", color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                            if (conv.lastMessage.isNotBlank()) {
                                Text(conv.lastMessage, color = TextSecondary, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            }
                        }
                        Icon(Icons.Filled.ChevronRight, contentDescription = null, tint = TextMuted, modifier = Modifier.size(18.dp))
                    }
                }

                HorizontalDivider(color = BorderSubtle, thickness = 1.dp)
                Text("Start New Chat As...", color = TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)

                personas.forEach { p ->
                    val pUrl = UcpApi.resolveMediaUrl(hostUrl, p.avatarPath)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(SurfaceCard)
                            .border(1.dp, BorderSubtle, RoundedCornerShape(12.dp))
                            .clickable { startNewChatWithPersona(target, p) }
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier.size(32.dp).clip(CircleShape).background(SurfaceElevated),
                            contentAlignment = Alignment.Center
                        ) {
                            if (pUrl.isNotBlank()) {
                                AsyncImage(model = pUrl, contentDescription = p.name, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                            } else {
                                Icon(Icons.Filled.Person, contentDescription = p.name, tint = TextPrimary, modifier = Modifier.size(16.dp))
                            }
                        }
                        Text(p.name, color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Medium, modifier = Modifier.weight(1f))
                        Text("New Chat", color = AccentBlue, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }

    // Confirm Delete Character / World Dialog
    deleteEntityTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { deleteEntityTarget = null },
            containerColor = SurfaceCard,
            title = { Text("Delete ${target.name}?", color = TextPrimary) },
            text = {
                Text(
                    "This removes ${target.name} from your uChar library and deletes its local avatar file.",
                    color = TextSecondary,
                    fontSize = 13.sp
                )
            },
            confirmButton = {
                Button(
                    onClick = {
                        scope.launch {
                            if (target.mode == "world") {
                                UcpApi.deleteWorld(hostUrl, target.id)
                            } else {
                                UcpApi.deleteCharacter(hostUrl, target.id)
                            }
                            deleteEntityTarget = null
                            refreshAll()
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AccentRuby, contentColor = Color.White)
                ) { Text("Delete") }
            },
            dismissButton = {
                TextButton(onClick = { deleteEntityTarget = null }) { Text("Cancel", color = TextSecondary) }
            }
        )
    }

    if (showSovereignModal) {
        SovereignParodyDialog(
            gpuName = gpuName,
            onDismiss = { showSovereignModal = false }
        )
    }
}

@Composable
private fun LibraryRowCard(
    title: String,
    subtitle: String,
    badge: String,
    imageUrl: String,
    onClick: () -> Unit,
    onDelete: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(SurfaceCard)
            .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
            .clickable { onClick() }
            .padding(start = 12.dp, top = 10.dp, bottom = 10.dp, end = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Box(
            modifier = Modifier.size(54.dp).clip(CircleShape).background(SurfaceElevated),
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
            Text(title, color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(subtitle, color = TextSecondary, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
        IconButton(onClick = onDelete) {
            Icon(Icons.Outlined.Delete, contentDescription = "Delete $title", tint = TextMuted, modifier = Modifier.size(19.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
private fun DiscoverTab(
    hostUrl: String,
    gpuName: String,
    sysSettings: UcpSystemSettings,
    characters: List<UcpCharacter>,
    worlds: List<UcpWorld>,
    onUpdateSearchSettings: (sources: List<String>, mode: String) -> Unit,
    onTapCharacter: (UcpCharacter) -> Unit,
    onTapWorld: (UcpWorld) -> Unit,
    onDeleteCharacter: (UcpCharacter) -> Unit,
    onDeleteWorld: (UcpWorld) -> Unit,
    onOpenSovereign: () -> Unit,
    onImported: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val focusManager = LocalFocusManager.current

    var query by remember { mutableStateOf("") }
    var items by remember { mutableStateOf<List<UcpStoreItem>>(emptyList()) }
    var activeMode by remember(sysSettings.searchMode) { mutableStateOf(sysSettings.searchMode) }
    var broadAvailable by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var importingId by remember { mutableStateOf<String?>(null) }
    var statusText by remember { mutableStateOf("") }
    var previewItem by remember { mutableStateOf<UcpStoreItem?>(null) }
    var showFilterSheet by remember { mutableStateOf(false) }

    fun doSearch(overrideMode: String? = null, overrideSources: List<String>? = null) {
        val useMode = overrideMode ?: sysSettings.searchMode
        val useSources = overrideSources ?: sysSettings.searchSources
        scope.launch {
            loading = true
            statusText = ""
            val res = UcpApi.searchStore(hostUrl, query, sysSettings.nsfwEnabled, useSources, useMode)
            items = res.items
            activeMode = res.mode
            broadAvailable = res.broadAvailable
            loading = false
        }
    }

    LaunchedEffect(sysSettings.nsfwEnabled, sysSettings.searchSources, sysSettings.searchMode) {
        doSearch()
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(14.dp))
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
                border = BorderStroke(1.dp, BorderSubtle)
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
        Spacer(Modifier.height(12.dp))

        // Clean Search field (Enter/Search on keyboard) + Filter button
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Search characters...", color = TextMuted, fontSize = 14.sp) },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = "Search", tint = TextMuted, modifier = Modifier.size(20.dp)) },
                trailingIcon = {
                    if (query.isNotEmpty()) {
                        IconButton(onClick = {
                            query = ""
                            focusManager.clearFocus()
                            doSearch()
                        }) {
                            Icon(Icons.Filled.Close, contentDescription = "Clear", tint = TextMuted, modifier = Modifier.size(18.dp))
                        }
                    }
                },
                singleLine = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(
                    onSearch = {
                        focusManager.clearFocus()
                        doSearch()
                    }
                ),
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

            IconButton(
                onClick = { showFilterSheet = true },
                modifier = Modifier
                    .size(48.dp)
                    .clip(CircleShape)
                    .background(SurfaceCard)
                    .border(1.dp, BorderSubtle, CircleShape)
            ) {
                Icon(Icons.Filled.Tune, contentDescription = "Search Filters", tint = TextPrimary, modifier = Modifier.size(20.dp))
            }
        }

        if (statusText.isNotBlank()) {
            Spacer(Modifier.height(8.dp))
            Text(statusText, color = AccentBlue, fontSize = 12.sp, fontWeight = FontWeight.Medium)
        } else {
            Spacer(Modifier.height(6.dp))
        }

        LazyColumn(
            contentPadding = PaddingValues(vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            val qLower = query.trim().lowercase()
            val matchingWorlds = worlds.filter { qLower.isBlank() || it.name.lowercase().contains(qLower) }
            val matchingChars = characters.filter { qLower.isBlank() || it.name.lowercase().contains(qLower) }

            if (matchingWorlds.isNotEmpty() || matchingChars.isNotEmpty()) {
                item {
                    Text("Your Bots & Worlds", color = TextPrimary, fontSize = 17.sp, fontWeight = FontWeight.Bold)
                }
                items(matchingWorlds) { w ->
                    LibraryRowCard(
                        title = w.name,
                        subtitle = w.description,
                        badge = "WORLD",
                        imageUrl = UcpApi.resolveMediaUrl(hostUrl, w.bannerPath),
                        onClick = { onTapWorld(w) },
                        onDelete = { onDeleteWorld(w) }
                    )
                }
                items(matchingChars) { c ->
                    LibraryRowCard(
                        title = c.name,
                        subtitle = c.traits.ifBlank { c.systemPrompt },
                        badge = "CHARACTER",
                        imageUrl = UcpApi.resolveMediaUrl(hostUrl, c.avatarPath),
                        onClick = { onTapCharacter(c) },
                        onDelete = { onDeleteCharacter(c) }
                    )
                }
            }

            item {
                Spacer(Modifier.height(4.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Discover", color = TextPrimary, fontSize = 17.sp, fontWeight = FontWeight.Bold)
                    Text(
                        "${if (activeMode == "precise") "Precise" else "Broad"} · ${sysSettings.searchSources.size} sources",
                        color = TextMuted,
                        fontSize = 11.sp,
                        modifier = Modifier.clickable { showFilterSheet = true }
                    )
                }
            }

            if (loading) {
                item {
                    Box(Modifier.fillMaxWidth().padding(vertical = 28.dp), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = AccentBlue)
                    }
                }
            } else {
                if (items.isEmpty() && query.isNotBlank()) {
                    item {
                        Column(
                            modifier = Modifier.fillMaxWidth().padding(vertical = 20.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text(
                                "No exact matches found for \"$query\".",
                                color = TextSecondary,
                                fontSize = 13.sp
                            )
                            if (activeMode == "precise") {
                                Button(
                                    onClick = { doSearch(overrideMode = "broad") },
                                    shape = RoundedCornerShape(20.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = SurfaceElevated, contentColor = TextPrimary)
                                ) {
                                    Text("Expand to Broader Search", fontSize = 13.sp, fontWeight = FontWeight.Medium)
                                }
                            }
                        }
                    }
                }

                items(items) { item ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(SurfaceCard)
                            .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
                            .clickable { previewItem = item }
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
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    item.name,
                                    color = TextPrimary,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    modifier = Modifier.weight(1f, fill = false)
                                )
                                Surface(
                                    shape = RoundedCornerShape(8.dp),
                                    color = SurfaceElevated
                                ) {
                                    Text(
                                        item.sourceLabel,
                                        color = AccentBlue,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Medium,
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                    )
                                }
                            }
                            Text(
                                buildString {
                                    append("by ${item.author}")
                                    if (item.tokens > 0) append(" · ${item.tokens} tok")
                                },
                                color = TextMuted,
                                fontSize = 11.sp
                            )
                            Text(item.tagline, color = TextSecondary, fontSize = 12.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                        Icon(Icons.Filled.ChevronRight, contentDescription = "Preview", tint = TextMuted)
                    }
                }

                // Offer 1-tap Broad expansion at bottom of Precise results when more results exist
                if (activeMode == "precise" && broadAvailable && query.isNotBlank() && items.isNotEmpty()) {
                    item {
                        Box(
                            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            OutlinedButton(
                                onClick = { doSearch(overrideMode = "broad") },
                                shape = RoundedCornerShape(20.dp)
                            ) {
                                Text("Show Broader Results", color = TextPrimary, fontSize = 13.sp)
                            }
                        }
                    }
                }
            }
        }
    }

    // Search Sources & Precision Filter Sheet
    if (showFilterSheet) {
        val allSources = listOf(
            "chub" to "Chub.ai",
            "wyvern" to "WyvernChat",
            "pygmalion" to "Pygmalion"
        )
        ModalBottomSheet(
            onDismissRequest = { showFilterSheet = false },
            containerColor = Color(0xFF141418)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 18.dp)
                    .padding(bottom = 32.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                Text("Search Filters", color = TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)

                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Sources", color = TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        allSources.forEach { (key, label) ->
                            val selected = sysSettings.searchSources.contains(key)
                            FilterChip(
                                selected = selected,
                                onClick = {
                                    val next = if (selected) {
                                        val reduced = sysSettings.searchSources - key
                                        if (reduced.isEmpty()) listOf(key) else reduced
                                    } else {
                                        sysSettings.searchSources + key
                                    }
                                    onUpdateSearchSettings(next, sysSettings.searchMode)
                                },
                                label = { Text(label) }
                            )
                        }
                    }
                }

                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Search Precision", color = TextSecondary, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        FilterChip(
                            selected = sysSettings.searchMode == "precise",
                            onClick = { onUpdateSearchSettings(sysSettings.searchSources, "precise") },
                            label = { Text("Precise") }
                        )
                        FilterChip(
                            selected = sysSettings.searchMode == "broad",
                            onClick = { onUpdateSearchSettings(sysSettings.searchSources, "broad") },
                            label = { Text("Broad") }
                        )
                    }
                    Text(
                        if (sysSettings.searchMode == "precise")
                            "Precise ranks exact & all-word matches first, hiding unrelated noise. You can expand to Broad anytime."
                        else
                            "Broad includes partial & looser tag matches across all enabled sources.",
                        color = TextMuted,
                        fontSize = 11.sp
                    )
                }

                Button(
                    onClick = {
                        showFilterSheet = false
                        doSearch()
                    },
                    modifier = Modifier.fillMaxWidth().height(46.dp),
                    shape = RoundedCornerShape(23.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color.Black)
                ) {
                    Text("Apply", fontWeight = FontWeight.SemiBold)
                }
            }
        }
    }

    // Character Preview Sheet before adding to library
    previewItem?.let { item ->
        ModalBottomSheet(
            onDismissRequest = { if (importingId == null) previewItem = null },
            containerColor = Color(0xFF141418)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 18.dp)
                    .padding(bottom = 32.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(280.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .background(SurfaceElevated)
                ) {
                    AsyncImage(
                        model = item.maxResUrl.ifBlank { item.avatarUrl },
                        contentDescription = item.name,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                Brush.verticalGradient(
                                    colors = listOf(Color.Transparent, Color.Transparent, Color(0xE6000000))
                                )
                            )
                    )
                    Column(
                        modifier = Modifier.align(Alignment.BottomStart).padding(14.dp)
                    ) {
                        Text(item.name, color = TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                        Text("by ${item.author} · ${item.tokens} tokens", color = TextSecondary, fontSize = 12.sp)
                    }
                }

                if (item.tagline.isNotBlank()) {
                    Text(item.tagline, color = TextPrimary.copy(alpha = 0.9f), fontSize = 14.sp, lineHeight = 20.sp)
                }

                if (item.topics.isNotEmpty()) {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        item.topics.forEach { t ->
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = SurfaceElevated,
                                border = BorderStroke(1.dp, BorderSubtle)
                            ) {
                                Text(t, color = TextSecondary, fontSize = 11.sp, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp))
                            }
                        }
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(
                        onClick = { previewItem = null },
                        enabled = importingId == null,
                        modifier = Modifier.weight(1f).height(48.dp),
                        shape = RoundedCornerShape(24.dp)
                    ) {
                        Text("Close", color = TextSecondary)
                    }
                    Button(
                        onClick = {
                            scope.launch {
                                importingId = item.id
                                val ok = UcpApi.importStoreItem(hostUrl, item)
                                importingId = null
                                previewItem = null
                                statusText = if (ok) "Added ${item.name} to Your Bots" else "Import failed"
                                if (ok) onImported()
                            }
                        },
                        enabled = importingId == null,
                        modifier = Modifier.weight(1.6f).height(48.dp),
                        shape = RoundedCornerShape(24.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color.Black)
                    ) {
                        Text(
                            if (importingId == item.id) "Importing..." else "Add to Library",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold
                        )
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
    personas: List<UcpPersona>,
    activePersona: UcpPersona?,
    onOpenConv: (UcpConversation, String, String) -> Unit,
    onDeleteConv: (String) -> Unit
) {
    // Subtle persona grouping — ONLY personas that have at least 1 active chat are shown
    val grouped = remember(conversations) {
        conversations.groupBy { it.playerName.ifBlank { "Player" } }
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(14.dp))
        Text("CHATS", color = TextPrimary, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Text("Messages stored forever on your U:\\ drive", color = TextMuted, fontSize = 12.sp)
        Spacer(Modifier.height(14.dp))

        if (conversations.isEmpty()) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text("No active chats yet. Tap a character in Discover to start.", color = TextSecondary, fontSize = 14.sp)
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(bottom = 24.dp)
            ) {
                grouped.forEach { (personaName, convList) ->
                    val personaObj = personas.firstOrNull { it.name.equals(personaName, ignoreCase = true) }
                    val personaAvatarUrl = UcpApi.resolveMediaUrl(hostUrl, personaObj?.avatarPath)

                    item(key = "header_$personaName") {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(top = 6.dp, bottom = 2.dp, start = 2.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Box(
                                modifier = Modifier.size(20.dp).clip(CircleShape).background(SurfaceElevated),
                                contentAlignment = Alignment.Center
                            ) {
                                if (personaAvatarUrl.isNotBlank()) {
                                    AsyncImage(
                                        model = personaAvatarUrl,
                                        contentDescription = personaName,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier.fillMaxSize()
                                    )
                                } else {
                                    Text(personaName.take(1).uppercase(), color = TextSecondary, fontSize = 9.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                            Text(
                                text = personaName,
                                color = TextSecondary,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                                letterSpacing = 0.4.sp
                            )
                            Text(
                                text = "· ${convList.size}",
                                color = TextMuted,
                                fontSize = 11.sp
                            )
                        }
                    }

                    items(convList, key = { it.id }) { conv ->
                        val charObj = characters.firstOrNull { it.id == conv.characterId }
                        val worldObj = worlds.firstOrNull { it.id == conv.worldId }
                        val avatarPath = charObj?.avatarPath ?: worldObj?.bannerPath ?: ""
                        val avatarUrl = UcpApi.resolveMediaUrl(hostUrl, avatarPath)

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(SurfaceCard)
                                .clickable { onOpenConv(conv, avatarUrl, personaAvatarUrl) }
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
                                Text("${conv.messageCount} msgs", color = TextMuted, fontSize = 11.sp)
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
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ProfileTab(
    hostUrl: String,
    hostName: String,
    gpuName: String,
    vramUsedMb: Int,
    vramTotalMb: Int,
    sysSettings: UcpSystemSettings,
    personas: List<UcpPersona>,
    activePersona: UcpPersona?,
    onToggleNsfw: (Boolean) -> Unit,
    onUpdateSearchSettings: (sources: List<String>, mode: String) -> Unit,
    onUpdateChatSettings: (maxTokens: Int, temperature: Float) -> Unit,
    onSelectPersona: (UcpPersona) -> Unit,
    onCreatePersona: (String, String) -> Unit,
    onUpdatePersona: (String, String, String) -> Unit,
    onDeletePersona: (String) -> Unit,
    onOpenSovereign: () -> Unit,
    onUnpair: () -> Unit
) {
    var showCreateDialog by remember { mutableStateOf(false) }
    var editingPersona by remember { mutableStateOf<UcpPersona?>(null) }
    var nameDraft by remember { mutableStateOf("") }
    var bioDraft by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Profile & Settings", color = TextPrimary, fontSize = 22.sp, fontWeight = FontWeight.Bold)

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

        // Synced Chat Settings (Answer Length & Creativity)
        Text("Chat Settings", color = TextSecondary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
        var lengthDraft by remember(sysSettings.maxTokens) { mutableFloatStateOf(sysSettings.maxTokens.toFloat()) }
        var tempDraft by remember(sysSettings.temperature) { mutableFloatStateOf(sysSettings.temperature) }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(SurfaceCard)
                .border(1.dp, BorderSubtle, RoundedCornerShape(12.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Answer Length", color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                Text(
                    "${lengthDraft.toInt()} tok",
                    color = AccentBlue,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }

            // Quick length presets
            val presets = listOf(
                "Short" to 110,
                "Medium" to 180,
                "Long" to 320,
                "Novel" to 550
            )
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                presets.forEach { (label, tok) ->
                    val isNear = kotlin.math.abs(lengthDraft.toInt() - tok) <= 20
                    FilterChip(
                        selected = isNear,
                        onClick = {
                            lengthDraft = tok.toFloat()
                            onUpdateChatSettings(tok, tempDraft)
                        },
                        label = { Text(label, fontSize = 12.sp) }
                    )
                }
            }

            Slider(
                value = lengthDraft,
                onValueChange = { lengthDraft = it },
                onValueChangeFinished = {
                    onUpdateChatSettings(lengthDraft.toInt(), tempDraft)
                },
                valueRange = 64f..768f,
                colors = SliderDefaults.colors(
                    thumbColor = TextPrimary,
                    activeTrackColor = AccentBlue,
                    inactiveTrackColor = SurfaceElevated
                )
            )

            HorizontalDivider(color = BorderSubtle, thickness = 1.dp)

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Creativity (Temperature)", color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                Text(
                    String.format("%.2f", tempDraft),
                    color = AccentBlue,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }

            Slider(
                value = tempDraft,
                onValueChange = { tempDraft = it },
                onValueChangeFinished = {
                    val rounded = (tempDraft * 100).toInt() / 100f
                    tempDraft = rounded
                    onUpdateChatSettings(lengthDraft.toInt(), rounded)
                },
                valueRange = 0.2f..1.3f,
                colors = SliderDefaults.colors(
                    thumbColor = TextPrimary,
                    activeTrackColor = AccentBlue,
                    inactiveTrackColor = SurfaceElevated
                )
            )
        }

        // Synced Content & Search Settings (PC Web UI + Mobile uCp)
        Text("Search & Content Settings", color = TextSecondary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(SurfaceCard)
                .border(1.dp, BorderSubtle, RoundedCornerShape(12.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onToggleNsfw(!sysSettings.nsfwEnabled) },
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                    Text("Allow NSFW Content", color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                    Text(
                        "Synced across Desktop Web & Mobile Discover search.",
                        color = TextMuted,
                        fontSize = 11.sp
                    )
                }
                Switch(
                    checked = sysSettings.nsfwEnabled,
                    onCheckedChange = onToggleNsfw,
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = Color.White,
                        checkedTrackColor = AccentRuby
                    )
                )
            }

            HorizontalDivider(color = BorderSubtle, thickness = 1.dp)

            Text("Default Search Precision", color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Medium)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = sysSettings.searchMode == "precise",
                    onClick = { onUpdateSearchSettings(sysSettings.searchSources, "precise") },
                    label = { Text("Precise") }
                )
                FilterChip(
                    selected = sysSettings.searchMode == "broad",
                    onClick = { onUpdateSearchSettings(sysSettings.searchSources, "broad") },
                    label = { Text("Broad") }
                )
            }

            HorizontalDivider(color = BorderSubtle, thickness = 1.dp)

            Text("Enabled Discover Sources", color = TextPrimary, fontSize = 14.sp, fontWeight = FontWeight.Medium)
            val allSources = listOf("chub" to "Chub.ai", "wyvern" to "WyvernChat", "pygmalion" to "Pygmalion")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                allSources.forEach { (key, label) ->
                    val selected = sysSettings.searchSources.contains(key)
                    FilterChip(
                        selected = selected,
                        onClick = {
                            val next = if (selected) {
                                val reduced = sysSettings.searchSources - key
                                if (reduced.isEmpty()) listOf(key) else reduced
                            } else {
                                sysSettings.searchSources + key
                            }
                            onUpdateSearchSettings(next, sysSettings.searchMode)
                        },
                        label = { Text(label) }
                    )
                }
            }
        }

        // Personas Section (Select, Add, Edit, Delete)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Personas", color = TextSecondary, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            TextButton(onClick = {
                nameDraft = ""
                bioDraft = ""
                showCreateDialog = true
            }) {
                Icon(Icons.Filled.Add, contentDescription = null, tint = AccentBlue, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text("Add Persona", color = AccentBlue, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }
        }

        personas.forEach { p ->
            val selected = activePersona?.id == p.id
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(SurfaceCard)
                    .border(1.dp, if (selected) AccentBlue else BorderSubtle, RoundedCornerShape(12.dp))
                    .clickable { onSelectPersona(p) }
                    .padding(start = 12.dp, top = 10.dp, bottom = 10.dp, end = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier.size(42.dp).clip(CircleShape).background(SurfaceElevated),
                    contentAlignment = Alignment.Center
                ) {
                    val url = UcpApi.resolveMediaUrl(hostUrl, p.avatarPath)
                    if (url.isNotBlank()) {
                        AsyncImage(model = url, contentDescription = p.name, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    } else {
                        Text(p.name.take(2).uppercase(), color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                    }
                }
                Column(modifier = Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(p.name, color = TextPrimary, fontSize = 15.sp, fontWeight = FontWeight.Medium)
                        if (selected) {
                            Text("Active", color = AccentBlue, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                    if (p.bio.isNotBlank()) {
                        Text(p.bio, color = TextMuted, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }
                IconButton(onClick = {
                    editingPersona = p
                    nameDraft = p.name
                    bioDraft = p.bio
                }) {
                    Icon(Icons.Filled.Edit, contentDescription = "Edit ${p.name}", tint = TextSecondary, modifier = Modifier.size(18.dp))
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

    // Create Persona Dialog
    if (showCreateDialog) {
        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            containerColor = SurfaceCard,
            title = { Text("New Persona", color = TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = nameDraft,
                        onValueChange = { nameDraft = it },
                        label = { Text("Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = bioDraft,
                        onValueChange = { bioDraft = it },
                        label = { Text("Description / Bio") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (nameDraft.isNotBlank()) {
                            onCreatePersona(nameDraft.trim(), bioDraft.trim())
                            showCreateDialog = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
                ) { Text("Create") }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) { Text("Cancel", color = TextSecondary) }
            }
        )
    }

    // Edit / Delete Persona Dialog
    editingPersona?.let { target ->
        AlertDialog(
            onDismissRequest = { editingPersona = null },
            containerColor = SurfaceCard,
            title = { Text("Edit Persona", color = TextPrimary) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = nameDraft,
                        onValueChange = { nameDraft = it },
                        label = { Text("Name") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = bioDraft,
                        onValueChange = { bioDraft = it },
                        label = { Text("Description / Bio") },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (nameDraft.isNotBlank()) {
                            onUpdatePersona(target.id, nameDraft.trim(), bioDraft.trim())
                            editingPersona = null
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = TextPrimary, contentColor = BgObsidian)
                ) { Text("Save") }
            },
            dismissButton = {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (personas.size > 1) {
                        TextButton(onClick = {
                            onDeletePersona(target.id)
                            editingPersona = null
                        }) { Text("Delete", color = AccentRuby) }
                    }
                    TextButton(onClick = { editingPersona = null }) { Text("Cancel", color = TextSecondary) }
                }
            }
        )
    }
}
