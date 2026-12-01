package com.uchar.ucp.data

import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class HostStatus(
    val online: Boolean,
    val gpu: String = "GPU",
    val version: String = "",
    val error: String? = null
)

data class PairResult(
    val success: Boolean,
    val deviceId: String = "",
    val token: String = "",
    val hostName: String = "uChar Host",
    val error: String? = null
)

object UcpApi {
    private val client = OkHttpClient.Builder()
        .connectTimeout(5, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .build()

    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    suspend fun checkHostStatus(hostUrl: String): HostStatus = withContext(Dispatchers.IO) {
        val base = hostUrl.trimEnd('/')
        try {
            val req = Request.Builder()
                .url("$base/api/v1/system/status")
                .get()
                .build()
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    return@withContext HostStatus(false, error = "HTTP ${res.code}")
                }
                val body = res.body?.string().orEmpty()
                val json = JSONObject(body)
                HostStatus(
                    online = true,
                    gpu = json.optString("gpu", "RTX 4070"),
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
                    val detail = json.optString("detail", "Pairing failed (HTTP ${res.code})")
                    return@withContext PairResult(false, error = detail)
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
}
