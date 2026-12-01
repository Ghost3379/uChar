package com.uchar.ucp.data

import android.content.Context

class UcpPrefs(context: Context) {
    private val prefs = context.getSharedPreferences("ucp_prefs", Context.MODE_PRIVATE)

    var hostUrl: String?
        get() = prefs.getString("host_url", null)
        set(value) = prefs.edit().putString("host_url", value).apply()

    var hostName: String
        get() = prefs.getString("host_name", "uChar Host") ?: "uChar Host"
        set(value) = prefs.edit().putString("host_name", value).apply()

    var deviceId: String?
        get() = prefs.getString("device_id", null)
        set(value) = prefs.edit().putString("device_id", value).apply()

    var deviceToken: String?
        get() = prefs.getString("device_token", null)
        set(value) = prefs.edit().putString("device_token", value).apply()

    val isPaired: Boolean
        get() = !hostUrl.isNullOrBlank() && !deviceToken.isNullOrBlank()

    fun savePairing(url: String, host: String, id: String, token: String) {
        prefs.edit()
            .putString("host_url", url.trimEnd('/'))
            .putString("host_name", host)
            .putString("device_id", id)
            .putString("device_token", token)
            .apply()
    }

    fun clearPairing() {
        prefs.edit().clear().apply()
    }
}
