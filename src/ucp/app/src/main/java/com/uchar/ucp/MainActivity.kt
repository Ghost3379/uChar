package com.uchar.ucp

import android.os.Bundle
import androidx.activity.compose.setContent
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import com.uchar.ucp.data.UcpApi
import com.uchar.ucp.data.UcpPrefs
import com.uchar.ucp.ui.ConnectingScreen
import com.uchar.ucp.ui.ConsoleHostScreen
import com.uchar.ucp.ui.PairingScreen
import kotlinx.coroutines.delay

private enum class UcpRoute {
    CONNECTING,
    PAIRING,
    CONSOLE
}

class MainActivity : FragmentActivity() {

    private fun promptFingerprint(
        hostName: String,
        onSuccess: () -> Unit,
        onFallbackPasskey: () -> Unit
    ) {
        val biometricManager = BiometricManager.from(this)
        val canAuth = biometricManager.canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG or
                BiometricManager.Authenticators.BIOMETRIC_WEAK
        )
        if (canAuth != BiometricManager.BIOMETRIC_SUCCESS) {
            onFallbackPasskey()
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
                    // User tapped "Use Passkey" or cancelled -> fall back cleanly to passkey screen
                    onFallbackPasskey()
                }
            }
        )

        val promptInfo = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Unlock uCp")
            .setSubtitle("Verify fingerprint to connect to $hostName")
            .setNegativeButtonText("Use Passkey")
            .setAllowedAuthenticators(
                BiometricManager.Authenticators.BIOMETRIC_STRONG or
                    BiometricManager.Authenticators.BIOMETRIC_WEAK
            )
            .build()

        prompt.authenticate(promptInfo)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = UcpPrefs(this)

        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                var route by remember { mutableStateOf(UcpRoute.CONNECTING) }
                var statusText by remember { mutableStateOf("Connecting to uChar Host...") }
                var errorText by remember { mutableStateOf<String?>(null) }
                var retryTick by remember { mutableIntStateOf(0) }
                var biometricUnlocked by remember { mutableStateOf(false) }

                LaunchedEffect(route, retryTick) {
                    if (route != UcpRoute.CONNECTING) return@LaunchedEffect
                    errorText = null

                    if (!prefs.isPaired) {
                        statusText = "No paired host found..."
                        delay(600)
                        route = UcpRoute.PAIRING
                        return@LaunchedEffect
                    }

                    val targetUrl = prefs.hostUrl ?: ""
                    statusText = "Connecting to ${prefs.hostName}..."
                    val status = UcpApi.checkHostStatus(targetUrl)
                    if (status.online) {
                        statusText = "${status.gpu} Ready · Waiting for fingerprint..."
                        promptFingerprint(
                            hostName = prefs.hostName,
                            onSuccess = {
                                biometricUnlocked = true
                                route = UcpRoute.CONSOLE
                            },
                            onFallbackPasskey = {
                                biometricUnlocked = false
                                route = UcpRoute.CONSOLE
                            }
                        )
                    } else {
                        errorText = status.error ?: "Unable to connect over Tailscale / LAN"
                    }
                }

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

                    UcpRoute.CONSOLE -> ConsoleHostScreen(
                        hostUrl = prefs.hostUrl ?: "",
                        biometricUnlocked = biometricUnlocked,
                        onDisconnected = { reason ->
                            errorText = reason
                            route = UcpRoute.CONNECTING
                        }
                    )
                }
            }
        }
    }
}
