package com.uchar.ucp

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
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

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = UcpPrefs(this)

        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                var route by remember { mutableStateOf(UcpRoute.CONNECTING) }
                var statusText by remember { mutableStateOf("Connecting to uChar Host...") }
                var errorText by remember { mutableStateOf<String?>(null) }
                var retryTick by remember { mutableIntStateOf(0) }

                LaunchedEffect(route, retryTick) {
                    if (route != UcpRoute.CONNECTING) return@LaunchedEffect
                    errorText = null

                    if (!prefs.isPaired) {
                        statusText = "No paired host found..."
                        delay(650)
                        route = UcpRoute.PAIRING
                        return@LaunchedEffect
                    }

                    val targetUrl = prefs.hostUrl ?: ""
                    statusText = "Connecting to ${prefs.hostName}..."
                    val status = UcpApi.checkHostStatus(targetUrl)
                    if (status.online) {
                        statusText = "${status.gpu} Ready · ${status.version}"
                        delay(450)
                        route = UcpRoute.CONSOLE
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
