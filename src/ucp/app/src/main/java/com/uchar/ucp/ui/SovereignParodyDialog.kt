package com.uchar.ucp.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog

@Composable
fun SovereignParodyDialog(
    gpuName: String,
    onDismiss: () -> Unit
) {
    Dialog(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(22.dp))
                .background(Brush.verticalGradient(listOf(Color(0xFF2A121C), Color(0xFF111116))))
                .border(1.dp, AccentRuby.copy(alpha = 0.55f), RoundedCornerShape(22.dp))
                .padding(22.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text("SUBSCRIPTION", color = TextSecondary, fontSize = 11.sp, letterSpacing = 1.6.sp)
            Spacer(Modifier.height(6.dp))
            Text("uCp Sovereign", color = TextPrimary, fontSize = 26.sp, fontWeight = FontWeight.Bold)
            Text("Zero corporate paywalls. Your own silicon.", color = TextSecondary, fontSize = 12.sp)

            Spacer(Modifier.height(18.dp))

            val perks = listOf(
                "Unlimited messages (0 blue pieces needed)",
                "Direct access to your $gpuName",
                "Unlimited personas & story saves",
                "Zero ads, zero casino popups",
                "Messages stored forever on U:\\"
            )
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color(0x66000000))
                    .border(1.dp, BorderSubtle, RoundedCornerShape(14.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                perks.forEach { perk ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(perk, color = TextPrimary, fontSize = 13.sp, modifier = Modifier.weight(1f))
                        Icon(Icons.Filled.Check, contentDescription = null, tint = Color(0xFF10B981), modifier = Modifier.size(16.dp))
                    }
                }
            }

            Spacer(Modifier.height(18.dp))

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(12.dp))
                        .background(SurfaceCard)
                        .border(1.dp, BorderSubtle, RoundedCornerShape(12.dp))
                        .padding(12.dp)
                ) {
                    Text("Per Week", color = TextSecondary, fontSize = 11.sp)
                    Text("CHF 0.00", color = TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    Text("CHF 0.00 / day", color = TextMuted, fontSize = 10.sp)
                }
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(12.dp))
                        .background(SurfaceCard)
                        .border(1.5.dp, AccentRuby, RoundedCornerShape(12.dp))
                        .padding(12.dp)
                ) {
                    Text("Save 100%", color = AccentRuby, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                    Text("CHF 0.00", color = TextPrimary, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                    Text("Forever", color = TextMuted, fontSize = 10.sp)
                }
            }

            Spacer(Modifier.height(18.dp))

            Button(
                onClick = onDismiss,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(24.dp),
                colors = ButtonDefaults.buttonColors(containerColor = AccentRuby, contentColor = Color.White)
            ) {
                Text("Already Unlocked · You Own The GPU", fontWeight = FontWeight.Bold, fontSize = 13.sp)
            }
        }
    }
}
