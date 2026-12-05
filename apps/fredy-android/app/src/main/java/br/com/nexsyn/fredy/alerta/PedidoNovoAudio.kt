package br.com.nexsyn.fredy.alerta

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import br.com.nexsyn.fredy.R

class PedidoNovoAudio(private val context: Context) {
    private val handler = Handler(Looper.getMainLooper())
    private var player: MediaPlayer? = null
    private var foco: AudioFocusRequest? = null
    private var repetir = false
    private val repetirDepois = Runnable { repetirDoInicio() }

    fun tocar(loop: Boolean, aoTerminar: () -> Unit = {}) {
        parar()
        repetir = loop
        val attrs = atributosAlarme()
        val am = context.getSystemService(AudioManager::class.java)
        if (am != null) {
            garantirVolume(am)
            pedirFoco(am, attrs)
        }

        val afd = context.resources.openRawResourceFd(R.raw.pedido_novo)
        if (afd == null) {
            Log.w(TAG, "pedido_novo.wav ausente")
            return
        }

        val novo = MediaPlayer()
        try {
            novo.setAudioAttributes(attrs)
            novo.setDataSource(afd.fileDescriptor, afd.startOffset, afd.length)
            novo.isLooping = false
            novo.setVolume(1f, 1f)
            novo.setOnCompletionListener {
                if (repetir) {
                    handler.postDelayed(repetirDepois, PAUSA_ENTRE_REPETICOES_MS)
                } else {
                    aoTerminar()
                }
            }
            novo.setOnErrorListener { _, what, extra ->
                Log.w(TAG, "MediaPlayer erro what=$what extra=$extra")
                parar()
                true
            }
            novo.prepare()
            novo.start()
            player = novo
        } catch (erro: Exception) {
            Log.w(TAG, "falha ao tocar pedido_novo", erro)
            novo.release()
        } finally {
            runCatching { afd.close() }
        }
    }

    fun parar() {
        repetir = false
        handler.removeCallbacks(repetirDepois)
        runCatching {
            player?.setOnCompletionListener(null)
            player?.setOnErrorListener(null)
            if (player?.isPlaying == true) player?.stop()
            player?.release()
        }
        player = null
        soltarFoco()
    }

    private fun atributosAlarme(): AudioAttributes {
        @Suppress("DEPRECATION")
        return AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .setLegacyStreamType(AudioManager.STREAM_ALARM)
            .build()
    }

    private fun garantirVolume(am: AudioManager) {
        for (stream in intArrayOf(AudioManager.STREAM_ALARM, AudioManager.STREAM_NOTIFICATION)) {
            val alvo = VolumeAlarmePedido.volumeSeMudo(
                am.getStreamVolume(stream),
                am.getStreamMaxVolume(stream),
            ) ?: continue
            am.setStreamVolume(stream, alvo, 0)
        }
    }

    private fun pedirFoco(am: AudioManager, attrs: AudioAttributes) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attrs)
                .setAcceptsDelayedFocusGain(false)
                .build()
            am.requestAudioFocus(req)
            foco = req
            return
        }
        @Suppress("DEPRECATION")
        am.requestAudioFocus(null, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
    }

    private fun repetirDoInicio() {
        val atual = player ?: return
        if (!repetir) return
        runCatching {
            atual.seekTo(0)
            atual.start()
        }
    }

    private fun soltarFoco() {
        val am = context.getSystemService(AudioManager::class.java) ?: return
        val req = foco
        if (req != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            am.abandonAudioFocusRequest(req)
        }
        foco = null
    }

    companion object {
        private const val TAG = "FredyAlerta"
        private const val PAUSA_ENTRE_REPETICOES_MS = 6_000L
    }
}
