package com.uchar.ucp

import android.os.Bundle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.fragment.app.FragmentActivity
import com.uchar.ucp.data.UcpApi
import com.uchar.ucp.data.UcpPrefs
import com.uchar.ucp.ui.ConnectingScreen
import com.uchar.ucp.ui.PairingScreen
import com.uchar.ucp.ui.UcpChatScreen
import com.uchar.ucp.ui.UcpMainShell
import kotlinx.coroutines.delay

private enum class UcpRoute {
    CONNECTING,
    PAIRING,
    HOME,
    CHAT
}

private data class ActiveChatTarget(
    val convId: String,
    val title: String,
    val avatarUrl: String,
    val playerName: String,
    val personaAvatarUrl: String
)

class MainActivity : FragmentActivity() {

    private fun promptFingerprint(
        hostName: String,
        onSuccess: () -> Unit,
        onFallback: () -> Unit
    ) {
        val biometricManager = BiometricManager.from(this)
        val canAuth = biometricManager.canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.BIOMETRIC_WEAK
        )
        if (canAuth != BiometricManager.BIOMETRIC_SUCCESS) {
            onSuccess()
            return
        }

        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(
            this,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    super.onAuthenticationSucceeded(result)
                    onSuccess()
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    super.onAuthenticationError(errorCode, errString)
                    onFallback()
                }
            }
        )

        val promptInfo = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Unlock uCp")
            .setSubtitle("Verify fingerprint to connect to $hostName")
            .setNegativeButtonText("Skip")
            .setAllowedAuthenticators(
                BiometricManager.Authenticators.BIOMETRIC_STRONG or
                    BiometricManager.Authenticators.BIOMETRIC_WEAK
            )
            .build()

        prompt.authenticate(promptInfo)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val prefs = UcpPrefs(this)

        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                var route by remember { mutableStateOf(UcpRoute.CONNECTING) }
                var statusText by remember { mutableStateOf("Connecting to uChar Host...") }
                var errorText by remember { mutableStateOf<String?>(null) }
                var retryTick by remember { mutableIntStateOf(0) }
                var gpuName by remember { mutableStateOf("RTX 4070") }
                var vramUsedMb by remember { mutableIntStateOf(0) }
                var vramTotalMb by remember { mutableIntStateOf(12282) }
                var activeChat by remember { mutableStateOf<ActiveChatTarget?>(null) }

                LaunchedEffect(route, retryTick) {
                    if (route != UcpRoute.CONNECTING) return@LaunchedEffect
                    errorText = null

                    if (!prefs.isPaired) {
                        statusText = "No paired host found..."
                        delay(600)
                        route = UcpRoute.PAIRING
                        return@LaunchedEffect
                    }

                    var targetUrl = prefs.hostUrl ?: ""
                    statusText = "Connecting to ${prefs.hostName}..."
                    var status = UcpApi.checkHostStatus(targetUrl)

                    // Auto-discover PC on LAN if IP changed or server just restarted (zero QR rescan!)
                    if (!status.online) {
                        statusText = "Scanning Wi-Fi for ${prefs.hostName}..."
                        val discovered = UcpApi.discoverHostOnLan()
                        if (discovered != null) {
                            val (newUrl, newName) = discovered
                            val newStatus = UcpApi.checkHostStatus(newUrl)
                            if (newStatus.online) {
                                prefs.hostUrl = newUrl
                                if (newName.isNotBlank()) prefs.hostName = newName
                                targetUrl = newUrl
                                status = newStatus
                            }
                        }
                    }

                    // Fallback: try mDNS / NetBIOS hostname directly
                    if (!status.online && prefs.hostName.isNotBlank() && !prefs.hostName.contains(" ")) {
                        val hostFallback = "http://${prefs.hostName}:7777"
                        if (hostFallback != targetUrl) {
                            val fbStatus = UcpApi.checkHostStatus(hostFallback)
                            if (fbStatus.online) {
                                prefs.hostUrl = hostFallback
                                status = fbStatus
                            }
                        }
                    }

                    if (status.online) {
                        gpuName = status.gpu
                        vramUsedMb = status.vramUsedMb
                        vramTotalMb = status.vramTotalMb
                        statusText = "${status.gpu} Ready · Waiting for fingerprint..."
                        promptFingerprint(
                            hostName = prefs.hostName,
                            onSuccess = { route = UcpRoute.HOME },
                            onFallback = { route = UcpRoute.HOME }
                        )
                    } else {
                        errorText = status.error ?: "Unable to connect over Wi-Fi / Tailscale"
                    }
                }

                Box(modifier = Modifier.fillMaxSize().systemBarsPadding()) {
                    when (route) {
                        UcpRoute.CONNECTING -> ConnectingScreen(
                            hostName = prefs.hostName,
                            statusText = statusText,
                            errorText = errorText,
                            onRetry = { retryTick += 1 },
                            onOpenPairing = {
                                prefs.clearPairing()
                                route = UcpRoute.PAIRING
                            }
                        )

                        UcpRoute.PAIRING -> PairingScreen(
                            onPaired = { hostUrl, hostName, deviceId, token ->
                                prefs.savePairing(hostUrl, hostName, deviceId, token)
                                route = UcpRoute.CONNECTING
                                retryTick += 1
                            }
                        )

                        UcpRoute.HOME -> UcpMainShell(
                            hostUrl = prefs.hostUrl ?: "",
                            hostName = prefs.hostName,
                            gpuName = gpuName,
                            vramUsedMb = vramUsedMb,
                            vramTotalMb = vramTotalMb,
                            onOpenChat = { convId, title, avatarUrl, playerName, personaAvatarUrl ->
                                activeChat = ActiveChatTarget(convId, title, avatarUrl, playerName, personaAvatarUrl)
                                route = UcpRoute.CHAT
                            },
                            onUnpair = {
                                prefs.clearPairing()
                                route = UcpRoute.PAIRING
                            }
                        )

                        UcpRoute.CHAT -> {
                            BackHandler { route = UcpRoute.HOME }
                            val chat = activeChat
                            if (chat != null) {
                                UcpChatScreen(
                                    hostUrl = prefs.hostUrl ?: "",
                                    gpuName = gpuName,
                                    conversationId = chat.convId,
                                    title = chat.title,
                                    avatarUrl = chat.avatarUrl,
                                    playerName = chat.playerName,
                                    personaAvatarUrl = chat.personaAvatarUrl,
                                    onBack = { route = UcpRoute.HOME }
                                )
                            } else {
                                route = UcpRoute.HOME
                            }
                        }
                    }
                }
            }
        }
    }
}
