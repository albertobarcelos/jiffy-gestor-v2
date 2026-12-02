package br.com.nexsyn.fredy.print

import android.net.Network
import android.util.Log
import java.net.InetSocketAddress
import java.net.Proxy
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap

class TcpPrintService(
    private val connectTimeoutMs: Int = 15_000,
    private val soTimeoutMs: Int = 45_000,
    private val redesLan: () -> List<Network> = { emptyList() },
) {
    private val recentes = ConcurrentHashMap<String, Long>()

    fun imprimir(job: PrintJob): Resultado {
        val dest = TcpPrinterRefParser.parse(job.printerName)
            ?: return Resultado.erro("No Android a impressora precisa ser de rede (IP e porta).")

        val agora = System.currentTimeMillis()
        limparVelhos(agora)
        if (recentes.putIfAbsent(job.jobId, agora) != null) {
            return Resultado(ok = true, duplicate = true)
        }

        val payload = EscPosRenderer.render(job.document)
        if (payload.isEmpty()) {
            recentes.remove(job.jobId)
            return Resultado.erro("Cupom sem conteúdo para imprimir.")
        }

        val alvo = InetSocketAddress(TcpPrinterRefParser.inetAddress(dest.host), dest.port)
        var ultimo: Exception? = null

        for (rede in redesLan()) {
            try {
                enviar(rede.socketFactory.createSocket(), alvo, payload, job.copies)
                return Resultado(ok = true, duplicate = false)
            } catch (erro: Exception) {
                ultimo = erro
                Log.w(TAG, "TCP $alvo falhou na Wi-Fi/cabo", erro)
            }
        }

        return try {
            enviar(Socket(Proxy.NO_PROXY), alvo, payload, job.copies)
            Resultado(ok = true, duplicate = false)
        } catch (erro: Exception) {
            recentes.remove(job.jobId)
            Log.w(TAG, "TCP $alvo falhou", erro)
            Resultado.erro(TcpPrintErros.alcance(dest.host, dest.port, ultimo ?: erro))
        }
    }

    private fun enviar(socket: Socket, alvo: InetSocketAddress, payload: ByteArray, copies: Int) {
        socket.use {
            it.connect(alvo, connectTimeoutMs)
            it.tcpNoDelay = true
            it.soTimeout = soTimeoutMs
            val out = it.getOutputStream()
            repeat(copies) { _ -> out.write(payload) }
            out.flush()
        }
    }

    private fun limparVelhos(agora: Long) {
        val limite = agora - 2 * 60_000
        recentes.entries.removeIf { it.value < limite }
    }

    data class Resultado(
        val ok: Boolean,
        val duplicate: Boolean = false,
        val mensagem: String? = null,
    ) {
        fun toJson(): String {
            val msg = mensagem?.replace("\\", "\\\\")?.replace("\"", "\\\"")
            return buildString {
                append("{")
                append("\"ok\":").append(ok)
                append(",\"duplicate\":").append(duplicate)
                if (msg != null) append(",\"mensagem\":\"").append(msg).append("\"")
                append("}")
            }
        }

        companion object {
            fun erro(mensagem: String) = Resultado(ok = false, mensagem = mensagem)
        }
    }

    companion object {
        private const val TAG = "FredyPrint"
    }
}
