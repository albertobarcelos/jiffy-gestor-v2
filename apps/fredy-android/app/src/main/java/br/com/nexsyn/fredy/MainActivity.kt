package br.com.nexsyn.fredy

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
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
import br.com.nexsyn.fredy.print.PrintDispatcher
import br.com.nexsyn.fredy.print.PrintJobParser
import br.com.nexsyn.fredy.print.PrintResultado
import br.com.nexsyn.fredy.print.RedeLan
import br.com.nexsyn.fredy.print.SunmiInnerPrintService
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
    private val sunmiPrintService by lazy { SunmiInnerPrintService(applicationContext) }
    private val printService by lazy {
        PrintDispatcher(
            tcp = TcpPrintService(redesLan = { RedeLan.listar(applicationContext) })::imprimir,
            sunmi = sunmiPrintService::imprimir,
        )
    }
    private lateinit var webView: WebView
    private var ultimoTickHapticoMs = 0L
    private var avisoNearby: AlertDialog? = null
    private val pedirDispositivosPorPerto = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) { resultado ->
        if (resultado.values.all { it }) pedirConfirmacaoRedeSePrecisar()
        else mostrarAvisoDispositivosPorPerto()
    }
    private val pedirConfirmacaoRede = registerForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { pedirNotificacaoSePrecisar() }
    private val pedirNotificacao = registerForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { iniciarPresenca() }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView = FredyWebView(this)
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

        sunmiPrintService.preparar()
        pedirDispositivosPorPertoSePrecisar()
        webView.loadUrl(urlQuadro())
    }

    override fun onPause() {
        super.onPause()
        webView.resumeTimers()
    }

    override fun onStop() {
        super.onStop()
        webView.resumeTimers()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        webView.resumeTimers()
    }

    override fun onDestroy() {
        FredyPedidoAlertaService.encerrar(this)
        ioScope.cancel()
        webView.removeJavascriptInterface("FredyAndroid")
        webView.destroy()
        super.onDestroy()
    }

    /**
     * O Android bloqueia a impressora na rede na instalação e só tira o bloqueio
     * quando alguma permissão muda. O interruptor pode estar ligado e a rede seguir presa
     * até desligar e ligar. Pedir de novo a permissão que ainda falta dispara essa mudança.
     * Não trava a impressão se o cliente recusar.
     */
    private fun pedirDispositivosPorPertoSePrecisar() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            pedirNotificacaoSePrecisar()
            return
        }
        val faltando = permissoesRedeFaltando()
        if (faltando.isEmpty()) {
            pedirConfirmacaoRedeSePrecisar()
            return
        }
        pedirDispositivosPorPerto.launch(faltando.toTypedArray())
    }

    private fun pedirConfirmacaoRedeSePrecisar() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !concedida(Manifest.permission.BLUETOOTH_CONNECT)) {
            pedirConfirmacaoRede.launch(Manifest.permission.BLUETOOTH_CONNECT)
            return
        }
        pedirNotificacaoSePrecisar()
    }

    private fun permissoesRedeFaltando(): List<String> {
        val faltando = ArrayList<String>()
        if (!concedida(Manifest.permission.NEARBY_WIFI_DEVICES)) {
            faltando.add(Manifest.permission.NEARBY_WIFI_DEVICES)
        }
        if (permissaoExiste(PERMISSAO_REDE_LOCAL) && !concedida(PERMISSAO_REDE_LOCAL)) {
            faltando.add(PERMISSAO_REDE_LOCAL)
        }
        return faltando
    }

    private fun concedida(permissao: String): Boolean {
        return ContextCompat.checkSelfPermission(this, permissao) == PackageManager.PERMISSION_GRANTED
    }

    private fun permissaoExiste(nome: String): Boolean {
        return try {
            packageManager.getPermissionInfo(nome, 0)
            true
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
    }

    private fun mostrarAvisoDispositivosPorPerto() {
        if (permissoesRedeFaltando().isEmpty() || avisoNearby?.isShowing == true) return
        avisoNearby = AlertDialog.Builder(this)
            .setTitle("Dispositivos por perto")
            .setMessage(
                "Para imprimir na Wi-Fi, permita Dispositivos por perto. " +
                    "Se o aviso do Android não aparecer, abra Permissões e ligue essa opção.",
            )
            .setPositiveButton("Abrir configurações") { _, _ ->
                startActivity(
                    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                        data = Uri.fromParts("package", packageName, null)
                    },
                )
            }
            .setNegativeButton("Agora não") { _, _ -> pedirNotificacaoSePrecisar() }
            .setOnDismissListener { avisoNearby = null }
            .show()
    }

    private fun pedirNotificacaoSePrecisar() {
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
                PrintResultado.erro(erro.message ?: "Não foi possível imprimir.")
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
        private const val PERMISSAO_REDE_LOCAL = "android.permission.ACCESS_LOCAL_NETWORK"
        private const val SCRIPT_MARCA_CASCO =
            "window.__JIFFY_FREDY_ANDROID__=true;window.__JIFFY_FLOW_KIOSK__=true;"
    }
}
