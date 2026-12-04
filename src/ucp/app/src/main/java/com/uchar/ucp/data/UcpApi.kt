package com.uchar.ucp.data

import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.NetworkInterface
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

data class HostStatus(
    val online: Boolean,
    val gpu: String = "RTX 4070",
    val vramUsedMb: Int = 0,
    val vramTotalMb: Int = 12282,
    val version: String = "v0.3.0",
    val error: String? = null
)

data class PairResult(
    val success: Boolean,
    val deviceId: String = "",
    val token: String = "",
    val hostName: String = "uChar Host",
    val error: String? = null
)

data class UcpCharacter(
    val id: String,
    val name: String,
    val avatarPath: String,
    val systemPrompt: String,
    val traits: String,
    val scenario: String,
    val firstMes: String
)

data class UcpWorld(
    val id: String,
    val name: String,
    val bannerPath: String,
    val description: String,
    val narratorPrompt: String,
    val worldRules: String
)

data class UcpPersona(
    val id: String,
    val name: String,
    val avatarPath: String,
    val bio: String,
    val isDefault: Boolean
)

data class UcpConversation(
    val id: String,
    val mode: String,
    val characterId: String?,
    val worldId: String?,
    val title: String,
    val playerName: String,
    val messageCount: Int,
    val lastMessage: String
)

data class UcpMessage(
    val id: Int,
    val sender: String,
    val speakerName: String,
    val content: String,
    val swipes: List<String>,
    val swipeIndex: Int
)

data class UcpAnchor(
    val id: Int,
    val fact: String,
    val isPinned: Boolean
)

data class UcpEpisode(
    val id: Int,
    val chapterIndex: Int,
    val summary: String,
    val keywords: String
)

data class UcpStoreItem(
    val id: String,
    val source: String,
    val sourceLabel: String,
    val sourceId: String,
    val name: String,
    val author: String,
    val fullPath: String,
    val tagline: String,
    val avatarUrl: String,
    val maxResUrl: String,
    val topics: List<String>,
    val tokens: Int,
    val cardDataJson: String? = null
)

data class UcpStoreSearchResult(
    val items: List<UcpStoreItem>,
    val mode: String,
    val broadAvailable: Boolean
)

data class UcpSystemSettings(
    val nsfwEnabled: Boolean = false,
    val searchSources: List<String> = listOf("chub", "wyvern", "pygmalion"),
    val searchMode: String = "precise",
    val maxTokens: Int = 180,
    val temperature: Float = 0.85f
)

data class UcpConversationDetail(
    val id: String,
    val title: String,
    val mode: String,
    val userPersonaId: String,
    val playerName: String,
    val playerAvatarPath: String,
    val firstMes: String,
    val scenario: String,
    val entityAvatarPath: String,
    val messageCount: Int,
    val messages: List<UcpMessage>,
    val anchors: List<UcpAnchor>,
    val episodes: List<UcpEpisode> = emptyList()
)

object UcpApi {
    private val client = OkHttpClient.Builder()
        .connectTimeout(6, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()

    private val streamClient = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(120, TimeUnit.SECONDS)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    fun resolveMediaUrl(hostUrl: String, path: String?): String {
        if (path.isNullOrBlank() || path == "null") return ""
        if (path.startsWith("http://") || path.startsWith("https://")) return path
        val base = hostUrl.trimEnd('/')
        return if (path.startsWith("/")) "$base$path" else "$base/$path"
    }

    /**
     * Broadcasts a UDP discovery ping on port 7778 across global + per-interface subnet broadcasts
     * so uCp automatically finds the PC whenever the router assigns a new Wi-Fi/LAN IP.
     */
    suspend fun discoverHostOnLan(timeoutMs: Int = 2200): Pair<String, String>? = withContext(Dispatchers.IO) {
        var socket: DatagramSocket? = null
        try {
            socket = DatagramSocket().apply {
                broadcast = true
                soTimeout = timeoutMs
            }
            val msg = "UCHAR_DISCOVER".toByteArray(Charsets.UTF_8)
            val targets = linkedSetOf<InetAddress>()
            try { targets.add(InetAddress.getByName("255.255.255.255")) } catch (_: Exception) {}
            try {
                val ifaces = NetworkInterface.getNetworkInterfaces()
                while (ifaces != null && ifaces.hasMoreElements()) {
                    val iface = ifaces.nextElement()
                    if (!iface.isUp || iface.isLoopback) continue
                    for (ia in iface.interfaceAddresses) {
                        ia.broadcast?.let { targets.add(it) }
                    }
                }
            } catch (_: Exception) {}

            for (addr in targets) {
                try {
                    socket.send(DatagramPacket(msg, msg.size, addr, 7778))
                } catch (_: Exception) {}
            }

            val buf = ByteArray(1024)
            val recv = DatagramPacket(buf, buf.size)
            socket.receive(recv)
            val raw = String(recv.data, 0, recv.length, Charsets.UTF_8)
            val json = JSONObject(raw)
            val host = json.optString("host", "").trimEnd('/')
            val hostname = json.optString("hostname", "uChar Host")
            if (host.startsWith("http")) Pair(host, hostname) else null
        } catch (_: Exception) {
            null
        } finally {
            try { socket?.close() } catch (_: Exception) {}
        }
    }

    suspend fun checkHostStatus(hostUrl: String): HostStatus = withContext(Dispatchers.IO) {
        val base = hostUrl.trimEnd('/')
        try {
            val req = Request.Builder().url("$base/api/v1/system/status").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext HostStatus(false, error = "HTTP ${res.code}")
                val json = JSONObject(res.body?.string().orEmpty())
                HostStatus(
                    online = true,
                    gpu = json.optString("gpu", "RTX 4070"),
                    vramUsedMb = json.optInt("vram_used_mb", 0),
                    vramTotalMb = json.optInt("vram_total_mb", 12282),
                    version = json.optString("version", "v0.3.0")
                )
            }
        } catch (e: Exception) {
            HostStatus(false, error = e.message ?: "Host unreachable")
        }
    }

    suspend fun pairWithHost(hostUrl: String, code: String): PairResult = withContext(Dispatchers.IO) {
        val base = hostUrl.trimEnd('/')
        try {
            val payload = JSONObject().apply {
                put("code", code.trim())
                put("device_name", "${Build.MANUFACTURER} ${Build.MODEL}".trim())
                put("device_model", "Android ${Build.VERSION.RELEASE}")
            }
            val req = Request.Builder()
                .url("$base/api/v1/devices/pair")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                val body = res.body?.string().orEmpty()
                val json = if (body.isNotBlank()) JSONObject(body) else JSONObject()
                if (!res.isSuccessful) {
                    return@withContext PairResult(false, error = json.optString("detail", "HTTP ${res.code}"))
                }
                PairResult(
                    success = true,
                    deviceId = json.optString("device_id"),
                    token = json.optString("token"),
                    hostName = json.optString("host_name", "uChar Host")
                )
            }
        } catch (e: Exception) {
            PairResult(false, error = e.message ?: "Could not reach host")
        }
    }

    suspend fun listCharacters(hostUrl: String): List<UcpCharacter> = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/characters").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext emptyList()
                val arr = JSONArray(res.body?.string().orEmpty())
                (0 until arr.length()).map { i ->
                    val o = arr.getJSONObject(i)
                    UcpCharacter(
                        id = o.optString("id"),
                        name = o.optString("name"),
                        avatarPath = o.optString("avatar_path", ""),
                        systemPrompt = o.optString("system_prompt", ""),
                        traits = o.optString("personality_traits", ""),
                        scenario = o.optString("scenario", ""),
                        firstMes = o.optString("first_mes", "")
                    )
                }
            }
        } catch (_: Exception) { emptyList() }
    }

    suspend fun listWorlds(hostUrl: String): List<UcpWorld> = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/worlds").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext emptyList()
                val arr = JSONArray(res.body?.string().orEmpty())
                (0 until arr.length()).map { i ->
                    val o = arr.getJSONObject(i)
                    UcpWorld(
                        id = o.optString("id"),
                        name = o.optString("name"),
                        bannerPath = o.optString("banner_path", ""),
                        description = o.optString("description", ""),
                        narratorPrompt = o.optString("narrator_prompt", ""),
                        worldRules = o.optString("world_rules", "")
                    )
                }
            }
        } catch (_: Exception) { emptyList() }
    }

    suspend fun listPersonas(hostUrl: String): List<UcpPersona> = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/user-personas").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext emptyList()
                val arr = JSONArray(res.body?.string().orEmpty())
                (0 until arr.length()).map { i ->
                    val o = arr.getJSONObject(i)
                    UcpPersona(
                        id = o.optString("id"),
                        name = o.optString("name"),
                        avatarPath = o.optString("avatar_path", ""),
                        bio = o.optString("bio", ""),
                        isDefault = o.optInt("is_default", 0) == 1
                    )
                }
            }
        } catch (_: Exception) { emptyList() }
    }

    suspend fun listConversations(hostUrl: String, characterId: String? = null, worldId: String? = null): List<UcpConversation> = withContext(Dispatchers.IO) {
        try {
            val qs = buildString {
                if (!characterId.isNullOrBlank()) append("?character_id=${URLEncoder.encode(characterId, "UTF-8")}")
                else if (!worldId.isNullOrBlank()) append("?world_id=${URLEncoder.encode(worldId, "UTF-8")}")
            }
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/conversations$qs").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext emptyList()
                val arr = JSONArray(res.body?.string().orEmpty())
                (0 until arr.length()).map { i ->
                    val o = arr.getJSONObject(i)
                    UcpConversation(
                        id = o.optString("id"),
                        mode = o.optString("mode", "character"),
                        characterId = if (o.isNull("character_id")) null else o.optString("character_id"),
                        worldId = if (o.isNull("world_id")) null else o.optString("world_id"),
                        title = o.optString("title", "Session"),
                        playerName = o.optString("player_name", "Player"),
                        messageCount = o.optInt("message_count", 0),
                        lastMessage = o.optString("last_message", "")
                    )
                }
            }
        } catch (_: Exception) { emptyList() }
    }

    suspend fun createConversation(
        hostUrl: String,
        mode: String,
        characterId: String?,
        worldId: String?,
        personaId: String?,
        title: String
    ): String? = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("mode", mode)
                if (characterId != null) put("character_id", characterId)
                if (worldId != null) put("world_id", worldId)
                if (personaId != null) put("user_persona_id", personaId)
                put("title", title)
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/conversations")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext null
                JSONObject(res.body?.string().orEmpty()).optString("id")
            }
        } catch (_: Exception) { null }
    }

    suspend fun getConversation(hostUrl: String, convId: String): UcpConversationDetail? = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/conversations/$convId").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext null
                val root = JSONObject(res.body?.string().orEmpty())
                val conv = root.getJSONObject("conversation")
                val msgArr = root.getJSONArray("messages")
                val messages = (0 until msgArr.length()).map { i ->
                    val m = msgArr.getJSONObject(i)
                    val swArr = m.optJSONArray("swipes")
                    val swipes = if (swArr != null) {
                        (0 until swArr.length()).map { swArr.optString(it) }
                    } else listOf(m.optString("content"))
                    UcpMessage(
                        id = m.optInt("id"),
                        sender = m.optString("sender"),
                        speakerName = m.optString("speaker_name"),
                        content = m.optString("content"),
                        swipes = swipes,
                        swipeIndex = m.optInt("swipe_index", 0)
                    )
                }
                val drawer = root.optJSONObject("drawer")
                val ancArr = drawer?.optJSONArray("tier1_anchors") ?: JSONArray()
                val anchors = (0 until ancArr.length()).map { i ->
                    val a = ancArr.getJSONObject(i)
                    UcpAnchor(a.optInt("id"), a.optString("fact"), a.optInt("is_pinned", 1) == 1)
                }
                val epArr = drawer?.optJSONArray("tier3_episodes") ?: JSONArray()
                val episodes = (0 until epArr.length()).map { i ->
                    val e = epArr.getJSONObject(i)
                    UcpEpisode(
                        id = e.optInt("id"),
                        chapterIndex = e.optInt("chapter_index"),
                        summary = e.optString("summary"),
                        keywords = e.optString("keywords", "")
                    )
                }
                UcpConversationDetail(
                    id = conv.optString("id"),
                    title = conv.optString("title"),
                    mode = conv.optString("mode"),
                    userPersonaId = if (conv.isNull("user_persona_id")) "" else conv.optString("user_persona_id", ""),
                    playerName = conv.optString("player_name", "Player").ifBlank { "Player" },
                    playerAvatarPath = if (conv.isNull("player_avatar_path")) "" else conv.optString("player_avatar_path", ""),
                    firstMes = if (conv.isNull("first_mes")) "" else conv.optString("first_mes", ""),
                    scenario = if (conv.isNull("scenario")) "" else conv.optString("scenario", ""),
                    entityAvatarPath = if (conv.isNull("entity_avatar_path")) "" else conv.optString("entity_avatar_path", ""),
                    messageCount = conv.optInt("message_count", messages.size),
                    messages = messages,
                    anchors = anchors,
                    episodes = episodes
                )
            }
        } catch (_: Exception) { null }
    }

    suspend fun consolidateMemory(hostUrl: String, convId: String): Int = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/conversations/$convId/consolidate")
                .post("{}".toRequestBody(jsonMedia))
                .build()
            streamClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext 0
                JSONObject(res.body?.string().orEmpty()).optInt("chapters_created", 0)
            }
        } catch (_: Exception) { 0 }
    }

    suspend fun updateConversationPersona(hostUrl: String, convId: String, personaId: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply { put("user_persona_id", personaId) }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/conversations/$convId/persona")
                .patch(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun saveConversationMemory(hostUrl: String, convId: String, text: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply { put("text", text) }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/conversations/$convId/memory")
                .put(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun createPersona(hostUrl: String, name: String, bio: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("name", name)
                put("bio", bio)
                put("is_default", false)
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/user-personas")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun updatePersona(hostUrl: String, personaId: String, name: String, bio: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("name", name)
                put("bio", bio)
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/user-personas/$personaId")
                .patch(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun deletePersona(hostUrl: String, personaId: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/user-personas/$personaId").delete().build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun deleteCharacter(hostUrl: String, charId: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/characters/$charId").delete().build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun deleteWorld(hostUrl: String, worldId: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/worlds/$worldId").delete().build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun getSystemSettings(hostUrl: String): UcpSystemSettings = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/system/settings").get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext UcpSystemSettings()
                val o = JSONObject(res.body?.string().orEmpty())
                val srcArr = o.optJSONArray("search_sources")
                val sources = if (srcArr != null && srcArr.length() > 0) {
                    (0 until srcArr.length()).map { srcArr.optString(it) }
                } else listOf("chub", "wyvern", "pygmalion")
                UcpSystemSettings(
                    nsfwEnabled = o.optBoolean("nsfw_enabled", false),
                    searchSources = sources,
                    searchMode = o.optString("search_mode", "precise"),
                    maxTokens = o.optInt("max_tokens", 180),
                    temperature = o.optDouble("temperature", 0.85).toFloat()
                )
            }
        } catch (_: Exception) { UcpSystemSettings() }
    }

    suspend fun updateSystemSettings(
        hostUrl: String,
        nsfwEnabled: Boolean? = null,
        searchSources: List<String>? = null,
        searchMode: String? = null,
        maxTokens: Int? = null,
        temperature: Float? = null
    ): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                if (nsfwEnabled != null) put("nsfw_enabled", nsfwEnabled)
                if (searchSources != null) put("search_sources", JSONArray(searchSources))
                if (searchMode != null) put("search_mode", searchMode)
                if (maxTokens != null) put("max_tokens", maxTokens)
                if (temperature != null) put("temperature", temperature.toDouble())
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/system/settings")
                .patch(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun deleteConversation(hostUrl: String, convId: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/conversations/$convId").delete().build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun createCharacter(
        hostUrl: String,
        name: String,
        traits: String,
        systemPrompt: String,
        scenario: String,
        firstMes: String
    ): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("name", name)
                put("personality_traits", traits)
                put("system_prompt", systemPrompt)
                put("scenario", scenario)
                put("first_mes", firstMes)
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/characters")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun createWorld(
        hostUrl: String,
        name: String,
        description: String,
        narratorPrompt: String,
        worldRules: String
    ): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("name", name)
                put("description", description)
                put("narrator_prompt", narratorPrompt)
                put("world_rules", worldRules)
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/worlds")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun searchStore(
        hostUrl: String,
        query: String,
        nsfw: Boolean,
        sources: List<String> = listOf("chub", "wyvern", "pygmalion"),
        mode: String = "precise"
    ): UcpStoreSearchResult = withContext(Dispatchers.IO) {
        try {
            val qEnc = URLEncoder.encode(query, "UTF-8")
            val srcEnc = URLEncoder.encode(sources.joinToString(","), "UTF-8")
            val url = "${hostUrl.trimEnd('/')}/api/v1/store/search?q=$qEnc&nsfw=$nsfw&sources=$srcEnc&mode=$mode&limit=24"
            val req = Request.Builder().url(url).get().build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext UcpStoreSearchResult(emptyList(), mode, false)
                val root = JSONObject(res.body?.string().orEmpty())
                val itemsArr = root.optJSONArray("items") ?: JSONArray()
                val parsed = (0 until itemsArr.length()).map { i ->
                    val o = itemsArr.getJSONObject(i)
                    val tArr = o.optJSONArray("topics") ?: JSONArray()
                    val cardObj = o.optJSONObject("card_data")
                    UcpStoreItem(
                        id = o.optString("id"),
                        source = o.optString("source", "chub"),
                        sourceLabel = o.optString("source_label", "Chub.ai"),
                        sourceId = o.optString("source_id", ""),
                        name = o.optString("name"),
                        author = o.optString("author"),
                        fullPath = o.optString("full_path"),
                        tagline = o.optString("tagline"),
                        avatarUrl = o.optString("avatar_url"),
                        maxResUrl = o.optString("max_res_url"),
                        topics = (0 until tArr.length()).map { tArr.optString(it) },
                        tokens = o.optInt("tokens", 0),
                        cardDataJson = cardObj?.toString()
                    )
                }
                UcpStoreSearchResult(
                    items = parsed,
                    mode = root.optString("mode", mode),
                    broadAvailable = root.optBoolean("broad_available", false)
                )
            }
        } catch (_: Exception) { UcpStoreSearchResult(emptyList(), mode, false) }
    }

    suspend fun importStoreItem(hostUrl: String, item: UcpStoreItem): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("source", item.source)
                put("source_id", item.sourceId)
                put("full_path", item.fullPath)
                put("max_res_url", item.maxResUrl)
                put("avatar_url", item.avatarUrl)
                put("name", item.name)
                put("tagline", item.tagline)
                put("topics", JSONArray(item.topics))
                if (!item.cardDataJson.isNullOrBlank()) {
                    put("card_data", JSONObject(item.cardDataJson))
                }
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/store/import")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun addAnchor(hostUrl: String, convId: String, fact: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("conversation_id", convId)
                put("fact", fact)
                put("is_pinned", true)
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/memory/anchor")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun deleteAnchor(hostUrl: String, anchorId: Int): Boolean = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/memory/anchor/$anchorId").delete().build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun editMessage(hostUrl: String, msgId: Int, content: String): Boolean = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply { put("content", content) }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/messages/$msgId")
                .patch(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun deleteMessage(hostUrl: String, msgId: Int): Boolean = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder().url("${hostUrl.trimEnd('/')}/api/v1/messages/$msgId").delete().build()
            client.newCall(req).execute().use { it.isSuccessful }
        } catch (_: Exception) { false }
    }

    suspend fun swipeMessage(hostUrl: String, msgId: Int, swipeIndex: Int): UcpMessage? = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply { put("swipe_index", swipeIndex) }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/messages/$msgId/swipe")
                .patch(payload.toString().toRequestBody(jsonMedia))
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return@withContext null
                val o = JSONObject(res.body?.string().orEmpty())
                val swArr = o.optJSONArray("swipes") ?: JSONArray()
                UcpMessage(
                    id = o.optInt("id", msgId),
                    sender = "character",
                    speakerName = "",
                    content = o.optString("content"),
                    swipes = (0 until swArr.length()).map { swArr.optString(it) },
                    swipeIndex = o.optInt("swipe_index", swipeIndex)
                )
            }
        } catch (_: Exception) { null }
    }

    suspend fun streamChat(
        hostUrl: String,
        convId: String,
        message: String,
        regenerate: Boolean,
        temperature: Double? = null,
        maxTokens: Int? = null,
        onToken: (String) -> Unit,
        onReplace: (String) -> Unit,
        onDone: (Int, List<String>, Int) -> Unit,
        onError: (String) -> Unit
    ) = withContext(Dispatchers.IO) {
        try {
            val payload = JSONObject().apply {
                put("conversation_id", convId)
                put("message", message)
                if (temperature != null) put("temperature", temperature)
                if (maxTokens != null) put("max_tokens", maxTokens)
                put("regenerate", regenerate)
            }
            val req = Request.Builder()
                .url("${hostUrl.trimEnd('/')}/api/v1/chat/stream")
                .post(payload.toString().toRequestBody(jsonMedia))
                .build()

            streamClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    onError("HTTP ${res.code}")
                    return@withContext
                }
                val stream = res.body?.byteStream() ?: return@withContext
                BufferedReader(InputStreamReader(stream, Charsets.UTF_8)).use { reader ->
                    var line: String?
                    while (reader.readLine().also { line = it } != null) {
                        val trimmed = line?.trim().orEmpty()
                        if (!trimmed.startsWith("data: ")) continue
                        val rawJson = trimmed.removePrefix("data: ").trim()
                        if (rawJson.isEmpty()) continue
                        val obj = JSONObject(rawJson)
                        when {
                            obj.has("error") -> onError(obj.optString("error"))
                            obj.has("replace") -> onReplace(obj.optString("replace"))
                            obj.has("token") -> onToken(obj.optString("token"))
                            obj.optBoolean("done", false) -> {
                                val swArr = obj.optJSONArray("swipes")
                                val swipes = if (swArr != null) {
                                    (0 until swArr.length()).map { swArr.optString(it) }
                                } else emptyList()
                                onDone(
                                    obj.optInt("message_id", 0),
                                    swipes,
                                    obj.optInt("swipe_index", 0)
                                )
                            }
                        }
                    }
                }
            }
        } catch (e: Exception) {
            onError(e.message ?: "Stream interrupted")
        }
    }
}
