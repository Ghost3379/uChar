package com.uchar.ucp.ui

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.OptIn
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import com.uchar.ucp.data.UcpApi
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.util.concurrent.Executors

@Composable
fun PairingScreen(
    onPaired: (hostUrl: String, hostName: String, deviceId: String, token: String) -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted -> hasCameraPermission = granted }

    var manualHost by remember { mutableStateOf("http://") }
    var manualCode by remember { mutableStateOf("") }
    var isPairing by remember { mutableStateOf(false) }
    var statusMsg by remember { mutableStateOf("Scan the QR code in uChar Settings -> Devices") }

    fun submitPair(hostUrl: String, code: String) {
        if (isPairing) return
        isPairing = true
        statusMsg = "Pairing with $hostUrl..."
        scope.launch {
            val res = UcpApi.pairWithHost(hostUrl, code)
            if (res.success) {
                onPaired(hostUrl, res.hostName, res.deviceId, res.token)
            } else {
                statusMsg = res.error ?: "Pairing failed"
                isPairing = false
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Color(0xFF161D2B), Color(0xFF090B10))))
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Spacer(modifier = Modifier.height(24.dp))
        Text("Pair with uChar", color = Color(0xFFF8FAFC), fontSize = 26.sp, fontWeight = FontWeight.Bold)
        Spacer(modifier = Modifier.height(6.dp))
        Text(statusMsg, color = Color(0xFF94A3B8), fontSize = 13.sp)

        Spacer(modifier = Modifier.height(20.dp))

        // CameraX + ML Kit QR Scanner Box
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(260.dp)
                .clip(RoundedCornerShape(16.dp))
                .background(Color(0xFF151A25))
                .border(1.5.dp, Color(0xFF38BDF8), RoundedCornerShape(16.dp)),
            contentAlignment = Alignment.Center
        ) {
            if (hasCameraPermission) {
                QrCameraPreview(
                    onQrScanned = { raw ->
                        if (!isPairing) {
                            try {
                                val json = JSONObject(raw)
                                val host = json.optString("host")
                                val code = json.optString("code")
                                if (host.startsWith("http") && code.length == 6) {
                                    submitPair(host, code)
                                }
                            } catch (_: Exception) {
                                // Ignore non-uChar QR codes
                            }
                        }
                    }
                )
            } else {
                Button(
                    onClick = { permissionLauncher.launch(Manifest.permission.CAMERA) },
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFFF8FAFC),
                        contentColor = Color(0xFF090B10)
                    )
                ) {
                    Text("Enable Camera for QR Scan", fontWeight = FontWeight.SemiBold)
                }
            }
        }

        Spacer(modifier = Modifier.height(24.dp))
        Text("Or enter manually", color = Color(0xFF64748B), fontSize = 12.sp)
        Spacer(modifier = Modifier.height(12.dp))

        OutlinedTextField(
            value = manualHost,
            onValueChange = { manualHost = it },
            label = { Text("Host URL (e.g. http://100.x.y.z:7777)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(10.dp))
        OutlinedTextField(
            value = manualCode,
            onValueChange = { if (it.length <= 6) manualCode = it },
            label = { Text("6-Digit Pairing Code") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(16.dp))

        Button(
            onClick = { submitPair(manualHost.trim(), manualCode.trim()) },
            enabled = !isPairing && manualHost.startsWith("http") && manualCode.length == 6,
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(10.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = Color(0xFFF8FAFC),
                contentColor = Color(0xFF090B10)
            )
        ) {
            Text(if (isPairing) "Pairing..." else "Connect", fontWeight = FontWeight.SemiBold)
        }
    }
}

@OptIn(ExperimentalGetImage::class)
@Composable
private fun QrCameraPreview(onQrScanned: (String) -> Unit) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val cameraExecutor = remember { Executors.newSingleThreadExecutor() }
    val scanner = remember { BarcodeScanning.getClient() }

    DisposableEffect(Unit) {
        onDispose {
            cameraExecutor.shutdown()
            scanner.close()
        }
    }

    AndroidView(
        modifier = Modifier.fillMaxSize(),
        factory = { ctx ->
            val previewView = PreviewView(ctx)
            val cameraProviderFuture = ProcessCameraProvider.getInstance(ctx)
            cameraProviderFuture.addListener({
                val cameraProvider = cameraProviderFuture.get()
                val preview = Preview.Builder().build().also {
                    it.surfaceProvider = previewView.surfaceProvider
                }
                val analysis = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()
                    .also { imgAnalysis ->
                        imgAnalysis.setAnalyzer(cameraExecutor) { imageProxy ->
                            val mediaImage = imageProxy.image
                            if (mediaImage != null) {
                                val input = InputImage.fromMediaImage(
                                    mediaImage,
                                    imageProxy.imageInfo.rotationDegrees
                                )
                                scanner.process(input)
                                    .addOnSuccessListener { barcodes ->
                                        barcodes.firstOrNull()?.rawValue?.let { onQrScanned(it) }
                                    }
                                    .addOnCompleteListener { imageProxy.close() }
                            } else {
                                imageProxy.close()
                            }
                        }
                    }

                try {
                    cameraProvider.unbindAll()
                    cameraProvider.bindToLifecycle(
                        lifecycleOwner,
                        CameraSelector.DEFAULT_BACK_CAMERA,
                        preview,
                        analysis
                    )
                } catch (_: Exception) {
                }
            }, ContextCompat.getMainExecutor(ctx))
            previewView
        }
    )
}
