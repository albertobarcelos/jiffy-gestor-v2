package br.com.nexsyn.fredy.alerta

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import br.com.nexsyn.fredy.MainActivity
import br.com.nexsyn.fredy.R

class FredyPedidoAlertaService : Service() {
    private var player: MediaPlayer? = null
    private var alarmeAtivo = false
    private var wakeLock: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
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
                cancelarHeadsUp()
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
        super.onDestroy()
    }

    private fun tocarWav(loop: Boolean) {
        pararPlayer()
        val novo = MediaPlayer.create(this, R.raw.pedido_novo) ?: return
        novo.setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build(),
        )
        novo.isLooping = loop
        novo.setVolume(1f, 1f)
        if (!loop) {
            novo.setOnCompletionListener {
                if (!alarmeAtivo) pararPlayer()
            }
        }
        player = novo
        novo.start()
    }

    private fun pararPlayer() {
        runCatching {
            player?.setOnCompletionListener(null)
            if (player?.isPlaying == true) player?.stop()
            player?.release()
        }
        player = null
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
        nm.notify(NOTIF_HEADS_UP_ID, notificacaoPedidoNovo(titulo, texto))
    }

    private fun cancelarHeadsUp() {
        getSystemService(NotificationManager::class.java)?.cancel(NOTIF_HEADS_UP_ID)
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
                "Pedidos novos",
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                setSound(null, null)
                enableVibration(true)
                description = "Avisa na hora quando chega pedido novo"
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
        return NotificationCompat.Builder(this, CANAL_PEDIDOS)
            .setSmallIcon(R.drawable.fredy_icon)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setAutoCancel(true)
            .setOnlyAlertOnce(false)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setContentIntent(abrirApp())
            .setDefaults(NotificationCompat.DEFAULT_LIGHTS or NotificationCompat.DEFAULT_VIBRATE)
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
        private const val NOTIF_PRESENCA_ID = 7101
        private const val NOTIF_HEADS_UP_ID = 7102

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
