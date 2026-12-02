package br.com.nexsyn.fredy

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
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
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import br.com.nexsyn.fredy.alerta.FredyPedidoAlertaService
import br.com.nexsyn.fredy.print.PrintJobParser
import br.com.nexsyn.fredy.print.RedeLan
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
    private val printService by lazy {
        TcpPrintService(redesLan = { RedeLan.listarOuPedir(applicationContext) })
    }
    private lateinit var webView: WebView
    private var ultimoTickHapticoMs = 0L
    private val pedirNotificacao = registerForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { iniciarPresenca() }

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
            FredyAndroidBridge(
                onImprimirJob = { json, callbackId -> imprimirNaRede(json, callbackId) },
                onVibrarLeve = { webView.post { vibrarLeve() } },
                onTocarSomPedidoNovo = {
                    webView.post { FredyPedidoAlertaService.tocarUmaVez(this) }
                },
                onAvisarPedidoNovo = { titulo, texto ->
                    webView.post { FredyPedidoAlertaService.avisar(this, titulo, texto) }
                },
                onIniciarAlarmePedidoNovo = { titulo, texto ->
                    webView.post { FredyPedidoAlertaService.iniciarAlarme(this, titulo, texto) }
                },
                onPararAlarmePedidoNovo = {
                    webView.post { FredyPedidoAlertaService.pararAlarme(this) }
                },
            ),
            "FredyAndroid",
        )

        pedirPermissaoNotificacaoOuIniciarPresenca()
        webView.loadUrl(urlQuadro())
    }

    override fun onDestroy() {
        FredyPedidoAlertaService.encerrar(this)
        ioScope.cancel()
        webView.removeJavascriptInterface("FredyAndroid")
        webView.destroy()
        super.onDestroy()
    }

    /**
     * Única permissão runtime: notificação (Android 13+). Tocar WAV do app não pede
     * READ_MEDIA_AUDIO nem microfone — esses diálogos não liberam o alarme.
     */
    private fun pedirPermissaoNotificacaoOuIniciarPresenca() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) !=
                PackageManager.PERMISSION_GRANTED
        ) {
            pedirNotificacao.launch(Manifest.permission.POST_NOTIFICATIONS)
            return
        }
        iniciarPresenca()
    }

    private fun iniciarPresenca() {
        runCatching { FredyPedidoAlertaService.manterVivo(this) }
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

    private fun vibrarLeve() {
        val agora = SystemClock.uptimeMillis()
        if (agora - ultimoTickHapticoMs < 45) return
        ultimoTickHapticoMs = agora
        val vibrador = vibradorDoAparelho() ?: return
        if (!vibrador.hasVibrator()) return
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            vibrador.vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK))
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrador.vibrate(VibrationEffect.createOneShot(12, 28))
        } else {
            @Suppress("DEPRECATION")
            vibrador.vibrate(12)
        }
    }

    private fun vibradorDoAparelho(): Vibrator? {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSystemService(VibratorManager::class.java)?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(VIBRATOR_SERVICE) as? Vibrator
        }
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
