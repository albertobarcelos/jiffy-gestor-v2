package br.com.nexsyn.fredy

import android.webkit.JavascriptInterface

class FredyAndroidBridge(
    private val onImprimirJob: (json: String, callbackId: String) -> Unit,
    private val onVibrarLeve: () -> Unit,
    private val onTocarSomPedidoNovo: () -> Unit,
    private val onAvisarPedidoNovo: (titulo: String, texto: String) -> Unit,
    private val onIniciarAlarmePedidoNovo: (titulo: String, texto: String) -> Unit,
    private val onPararAlarmePedidoNovo: () -> Unit,
) {
    @JavascriptInterface
    fun imprimirJob(json: String, callbackId: String) {
        onImprimirJob(json, callbackId)
    }

    @JavascriptInterface
    fun vibrarLeve() {
        onVibrarLeve()
    }

    @JavascriptInterface
    fun tocarSomPedidoNovo() {
        onTocarSomPedidoNovo()
    }

    @JavascriptInterface
    fun avisarPedidoNovo(titulo: String, texto: String) {
        onAvisarPedidoNovo(titulo, texto)
    }

    @JavascriptInterface
    fun iniciarAlarmePedidoNovo(titulo: String, texto: String) {
        onIniciarAlarmePedidoNovo(titulo, texto)
    }

    @JavascriptInterface
    fun pararAlarmePedidoNovo() {
        onPararAlarmePedidoNovo()
    }
}
