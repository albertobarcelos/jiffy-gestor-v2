package br.com.nexsyn.fredy

import android.webkit.JavascriptInterface

class FredyAndroidBridge(
    private val onImprimirJob: (json: String, callbackId: String) -> Unit,
) {
    @JavascriptInterface
    fun imprimirJob(json: String, callbackId: String) {
        onImprimirJob(json, callbackId)
    }
}
