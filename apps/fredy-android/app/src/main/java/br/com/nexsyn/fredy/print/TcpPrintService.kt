package br.com.nexsyn.fredy.print

import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap

class TcpPrintService(
    private val connectTimeoutMs: Int = 8_000,
    private val soTimeoutMs: Int = 45_000,
) {
    private val recentes = ConcurrentHashMap<String, Long>()

    fun imprimir(job: PrintJob): Resultado {
        val dest = TcpPrinterRefParser.parse(job.printerName)
            ?: return Resultado.erro("No Android a impressora precisa ser de rede (IP e porta 9100).")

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

        return try {
            Socket().use { socket ->
                socket.soTimeout = soTimeoutMs
                socket.tcpNoDelay = true
                socket.connect(InetSocketAddress(dest.host, dest.port), connectTimeoutMs)
                val out = socket.getOutputStream()
                repeat(job.copies) { out.write(payload) }
                out.flush()
            }
            Resultado(ok = true, duplicate = false)
        } catch (_: Exception) {
            recentes.remove(job.jobId)
            Resultado.erro(
                "Não deu para alcançar ${dest.host}:${dest.port}. Confira o IP e se a impressora está na mesma Wi-Fi.",
            )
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
}
