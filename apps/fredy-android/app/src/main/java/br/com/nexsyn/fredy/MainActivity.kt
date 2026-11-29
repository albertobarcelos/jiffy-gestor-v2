package br.com.nexsyn.fredy

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import br.com.nexsyn.fredy.print.PrintJobParser
import br.com.nexsyn.fredy.print.TcpPrintService
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.net.URI

class MainActivity : ComponentActivity() {
    private val ioScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val printService = TcpPrintService()
    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView = WebView(this)
        setContentView(webView)
        WindowInsetsControllerCompat(window, webView).let { barras ->
            barras.hide(WindowInsetsCompat.Type.systemBars())
            barras.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }

        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (webView.canGoBack()) webView.goBack()
                }
            },
        )

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.setSupportZoom(false)
        settings.mediaPlaybackRequiresUserGesture = false
        settings.userAgentString =
            "${settings.userAgentString} Fredy/${BuildConfig.VERSION_NAME} FredyAndroid/${BuildConfig.VERSION_NAME}"

        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return !mesmaOrigemGestor(request.url.toString())
            }

            override fun onPageFinished(view: WebView, url: String?) {
                view.evaluateJavascript(SCRIPT_MARCA_CASCO, null)
            }
        }

        webView.addJavascriptInterface(
            FredyAndroidBridge { json, callbackId -> imprimirNaRede(json, callbackId) },
            "FredyAndroid",
        )

        webView.loadUrl(urlQuadro())
    }

    override fun onDestroy() {
        ioScope.cancel()
        webView.removeJavascriptInterface("FredyAndroid")
        webView.destroy()
        super.onDestroy()
    }

    private fun urlQuadro(): String {
        val base = BuildConfig.GESTOR_URL.trimEnd('/')
        return "$base/pedidos/empresas?gestor"
    }

    private fun mesmaOrigemGestor(url: String): Boolean {
        return runCatching {
            val alvo = URI(url)
            val gestor = URI(BuildConfig.GESTOR_URL)
            alvo.host.equals(gestor.host, ignoreCase = true)
        }.getOrDefault(false)
    }

    private fun imprimirNaRede(json: String, callbackId: String) {
        ioScope.launch {
            val resultado = runCatching {
                val job = PrintJobParser.parse(json)
                printService.imprimir(job)
            }.getOrElse { erro ->
                TcpPrintService.Resultado.erro(erro.message ?: "Não foi possível imprimir.")
            }
            entregarResultado(callbackId, resultado.toJson())
        }
    }

    private fun entregarResultado(callbackId: String, resultadoJson: String) {
        val id = JSONObject.quote(callbackId)
        val payload = JSONObject.quote(resultadoJson)
        webView.post {
            webView.evaluateJavascript(
                "window.__fredyAndroidOnResult && window.__fredyAndroidOnResult($id, $payload)",
                null,
            )
        }
    }

    companion object {
        private const val SCRIPT_MARCA_CASCO =
            "window.__JIFFY_FREDY_ANDROID__=true;window.__JIFFY_FLOW_KIOSK__=true;"
    }
}
