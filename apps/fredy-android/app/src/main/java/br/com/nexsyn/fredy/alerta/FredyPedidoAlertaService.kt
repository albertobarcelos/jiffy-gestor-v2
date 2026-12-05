package br.com.nexsyn.fredy.alerta

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import br.com.nexsyn.fredy.MainActivity
import br.com.nexsyn.fredy.R

class FredyPedidoAlertaService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private val renovacoesPopup = HashMap<Int, Runnable>()
    private lateinit var audio: PedidoNovoAudio
    private var alarmeAtivo = false
    private var wakeLock: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        audio = PedidoNovoAudio(this)
        garantirCanais()
        promoverForeground(
            notificacaoPresenca(),
            NOTIF_PRESENCA_ID,
        )
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_AVISAR -> {
                val titulo = intent.getStringExtra(EXTRA_TITULO).orEmpty().ifBlank { "Novo pedido" }
                val texto = intent.getStringExtra(EXTRA_TEXTO).orEmpty().ifBlank { "Há um pedido novo no Fredy" }
                mostrarHeadsUp(titulo, texto)
            }
            ACTION_INICIAR_ALARME -> {
                val titulo = intent.getStringExtra(EXTRA_TITULO).orEmpty().ifBlank { "Pedidos novos" }
                val texto = intent.getStringExtra(EXTRA_TEXTO).orEmpty()
                    .ifBlank { "Há pedidos aguardando no Fredy" }
                alarmeAtivo = true
                adquirirWakeLock()
                tocarWav(loop = true)
                promoverForeground(notificacaoAlarme(titulo, texto), NOTIF_PRESENCA_ID)
            }
            ACTION_TOCAR_UMA_VEZ -> {
                if (!alarmeAtivo) tocarWav(loop = false)
            }
            ACTION_PARAR_ALARME -> {
                alarmeAtivo = false
                pararPlayer()
                soltarWakeLock()
                promoverForeground(notificacaoPresenca(), NOTIF_PRESENCA_ID)
            }
            ACTION_ENCERRAR -> {
                alarmeAtivo = false
                pararPlayer()
                soltarWakeLock()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            else -> promoverForeground(notificacaoPresenca(), NOTIF_PRESENCA_ID)
        }
        return START_STICKY
    }

    override fun onDestroy() {
        alarmeAtivo = false
        pararPlayer()
        soltarWakeLock()
        renovacoesPopup.values.forEach { handler.removeCallbacks(it) }
        renovacoesPopup.clear()
        super.onDestroy()
    }

    private fun tocarWav(loop: Boolean) {
        audio.tocar(loop) {
            if (!alarmeAtivo) audio.parar()
        }
    }

    private fun pararPlayer() {
        if (::audio.isInitialized) audio.parar()
    }

    private fun adquirirWakeLock() {
        if (wakeLock?.isHeld == true) return
        val pm = getSystemService(PowerManager::class.java) ?: return
        wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "fredy:pedido-alarme").also {
            it.setReferenceCounted(false)
            it.acquire(10 * 60 * 1000L)
        }
    }

    private fun soltarWakeLock() {
        runCatching { if (wakeLock?.isHeld == true) wakeLock?.release() }
        wakeLock = null
    }

    private fun promoverForeground(notificacao: Notification, id: Int) {
        val tipos =
            ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC or
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        ServiceCompat.startForeground(this, id, notificacao, tipos)
    }

    private fun mostrarHeadsUp(titulo: String, texto: String) {
        val nm = getSystemService(NotificationManager::class.java) ?: return
        val id = idDoPedido(titulo, texto)
        renovacoesPopup.remove(id)?.let { handler.removeCallbacks(it) }
        val inicio = SystemClock.elapsedRealtime()
        nm.notify(id, notificacaoPedidoNovo(titulo, texto))
        val renovar = object : Runnable {
            override fun run() {
                if (SystemClock.elapsedRealtime() - inicio >= POPUP_VISIVEL_MS) {
                    renovacoesPopup.remove(id)
                    return
                }
                if (nm.activeNotifications.none { it.id == id }) {
                    renovacoesPopup.remove(id)
                    return
                }
                nm.notify(id, notificacaoPedidoNovo(titulo, texto))
                handler.postDelayed(this, POPUP_RENOVA_MS)
            }
        }
        renovacoesPopup[id] = renovar
        handler.postDelayed(renovar, POPUP_RENOVA_MS)
    }

    private fun idDoPedido(titulo: String, texto: String): Int {
        val hash = ("$titulo\u0000$texto").hashCode() and 0x7fffffff
        return NOTIF_PEDIDO_BASE + hash % 40_000
    }

    private fun garantirCanais() {
        val nm = getSystemService(NotificationManager::class.java) ?: return
        nm.createNotificationChannel(
            NotificationChannel(
                CANAL_PRESENCA,
                "Fredy ativo",
                NotificationManager.IMPORTANCE_LOW,
            ).apply {
                setSound(null, null)
                enableVibration(false)
                description = "Mantém o Fredy recebendo pedidos em segundo plano"
            },
        )
        nm.createNotificationChannel(
            NotificationChannel(
                CANAL_PEDIDOS,
                "Alarme de pedidos",
                NotificationManager.IMPORTANCE_LOW,
            ).apply {
                setSound(null, null)
                enableVibration(false)
                description = "Fica na barra enquanto há pedidos aguardando"
            },
        )
        nm.deleteNotificationChannel("fredy_pedidos_popup")
        nm.createNotificationChannel(
            NotificationChannel(
                CANAL_POPUP,
                "Pedidos novos",
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                description = "Desce um aviso na tela a cada pedido novo"
                setSound(null, null)
                enableVibration(false)
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
            },
        )
    }

    private fun abrirApp(): PendingIntent {
        val pendingFlags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        val abrir = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP)
            addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
        }
        return PendingIntent.getActivity(this, 0, abrir, pendingFlags)
    }

    private fun notificacaoPresenca(): Notification {
        return NotificationCompat.Builder(this, CANAL_PRESENCA)
            .setSmallIcon(R.drawable.fredy_icon)
            .setContentTitle(getString(R.string.app_name))
            .setContentText("Recebendo pedidos")
            .setOngoing(true)
            .setSilent(true)
            .setContentIntent(abrirApp())
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build()
    }

    private fun notificacaoAlarme(titulo: String, texto: String): Notification {
        return NotificationCompat.Builder(this, CANAL_PEDIDOS)
            .setSmallIcon(R.drawable.fredy_icon)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setOngoing(true)
            .setOnlyAlertOnce(false)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setContentIntent(abrirApp())
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build()
    }

    private fun notificacaoPedidoNovo(titulo: String, texto: String): Notification {
        return NotificationCompat.Builder(this, CANAL_POPUP)
            .setSmallIcon(R.drawable.fredy_icon)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setStyle(NotificationCompat.BigTextStyle().bigText(texto).setBigContentTitle(titulo))
            .setAutoCancel(true)
            .setOnlyAlertOnce(false)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(abrirApp())
            .build()
    }

    companion object {
        const val ACTION_MANTER_VIVO = "br.com.nexsyn.fredy.alerta.MANTER_VIVO"
        const val ACTION_AVISAR = "br.com.nexsyn.fredy.alerta.AVISAR"
        const val ACTION_INICIAR_ALARME = "br.com.nexsyn.fredy.alerta.INICIAR_ALARME"
        const val ACTION_TOCAR_UMA_VEZ = "br.com.nexsyn.fredy.alerta.TOCAR_UMA_VEZ"
        const val ACTION_PARAR_ALARME = "br.com.nexsyn.fredy.alerta.PARAR_ALARME"
        const val ACTION_ENCERRAR = "br.com.nexsyn.fredy.alerta.ENCERRAR"
        const val EXTRA_TITULO = "titulo"
        const val EXTRA_TEXTO = "texto"

        private const val CANAL_PRESENCA = "fredy_presenca"
        private const val CANAL_PEDIDOS = "fredy_pedidos"
        private const val CANAL_POPUP = "fredy_pedidos_popup_sem_som"
        private const val NOTIF_PRESENCA_ID = 7101
        private const val NOTIF_PEDIDO_BASE = 8_000
        private const val POPUP_VISIVEL_MS = 6_000L
        private const val POPUP_RENOVA_MS = 3_000L

        fun manterVivo(context: Context) {
            disparar(context, ACTION_MANTER_VIVO)
        }

        fun avisar(context: Context, titulo: String, texto: String) {
            disparar(context, ACTION_AVISAR) {
                putExtra(EXTRA_TITULO, titulo)
                putExtra(EXTRA_TEXTO, texto)
            }
        }

        fun iniciarAlarme(context: Context, titulo: String, texto: String) {
            disparar(context, ACTION_INICIAR_ALARME) {
                putExtra(EXTRA_TITULO, titulo)
                putExtra(EXTRA_TEXTO, texto)
            }
        }

        fun tocarUmaVez(context: Context) {
            disparar(context, ACTION_TOCAR_UMA_VEZ)
        }

        fun pararAlarme(context: Context) {
            disparar(context, ACTION_PARAR_ALARME)
        }

        fun encerrar(context: Context) {
            disparar(context, ACTION_ENCERRAR)
        }

        private fun disparar(
            context: Context,
            action: String,
            configurar: (Intent.() -> Unit)? = null,
        ) {
            val intent = Intent(context, FredyPedidoAlertaService::class.java).apply {
                this.action = action
                configurar?.invoke(this)
            }
            runCatching {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            }
        }
    }
}
