package com.uchar.ucp.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.PI
import kotlin.math.sin

@Composable
fun ConnectingScreen(
    hostName: String,
    statusText: String,
    errorText: String?,
    onRetry: () -> Unit,
    onOpenPairing: () -> Unit
) {
    val accent = Color(0xFF38BDF8)
    val bgTop = Color(0xFF161D2B)
    val bgBottom = Color(0xFF090B10)

    val infiniteTransition = rememberInfiniteTransition(label = "ps3_wave")
    val phase by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = (2f * PI).toFloat(),
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 9000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "wave_phase"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(bgTop, bgBottom)))
    ) {
        // Right-to-left flowing PS3-style ambient ribbon wave
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            for (layer in 0..2) {
                val baseY = h * (0.48f + layer * 0.055f)
                val amp = 36f + layer * 14f
                val freq = 0.0042f + layer * 0.0012f
                val path = Path()
                var x = 0f
                while (x <= w + 16f) {
                    val y = baseY + sin(x * freq + phase + layer * 1.1f) * amp
                    if (x == 0f) path.moveTo(x, y) else path.lineTo(x, y)
                    x += 16f
                }
                drawPath(
                    path = path,
                    color = accent.copy(alpha = 0.22f + layer * 0.08f),
                    style = Stroke(width = 2.2f)
                )
            }
        }

        Column(
            modifier = Modifier
                .align(Alignment.Center)
                .padding(horizontal = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(
                text = "uCp",
                color = Color(0xFFF8FAFC),
                fontSize = 44.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = (-1).sp
            )
            Text(
                text = "uChar Portable",
                color = Color(0xFF94A3B8),
                fontSize = 13.sp,
                letterSpacing = 1.5.sp
            )

            Spacer(modifier = Modifier.height(36.dp))

            if (errorText == null) {
                CircularProgressIndicator(
                    modifier = Modifier.size(32.dp),
                    color = accent,
                    strokeWidth = 2.5.dp
                )
                Spacer(modifier = Modifier.height(18.dp))
                Text(
                    text = statusText,
                    color = Color(0xFFF8FAFC),
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Medium
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = hostName,
                    color = Color(0xFF64748B),
                    fontSize = 12.sp
                )
            } else {
                Text(
                    text = "Could not reach $hostName",
                    color = Color(0xFFF8FAFC),
                    fontSize = 16.sp,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = errorText,
                    color = Color(0xFF94A3B8),
                    fontSize = 13.sp
                )
                Spacer(modifier = Modifier.height(24.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Button(
                        onClick = onRetry,
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFFF8FAFC),
                            contentColor = Color(0xFF090B10)
                        )
                    ) {
                        Text("Retry", fontWeight = FontWeight.SemiBold)
                    }
                    OutlinedButton(
                        onClick = onOpenPairing,
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Pair Host", color = Color(0xFFF8FAFC))
                    }
                }
            }
        }
    }
}
