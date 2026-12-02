package br.com.nexsyn.fredy.print

import android.net.Network
import android.util.Log
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap

class TcpPrintService(
    /** DantSu TcpConnection: timeout do connect em ms. 15s — o README deles usa 15ms e falha. */
    private val connectTimeoutMs: Int = 15_000,
    private val soTimeoutMs: Int = 45_000,
    private val redesLan: () -> List<Network> = { emptyList() },
    private val enderecosLan: () -> List<EnderecoLocalLan> = { OrigemLan.listarIpv4() },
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

        val locais = enderecosLan()
        var ultimo: Exception? = null

        try {
            enviarDantSu(dest, payload, job.copies)
            return Resultado(ok = true, duplicate = false)
        } catch (erro: Exception) {
            ultimo = erro
            Log.w(TAG, "TCP ${dest.host}:${dest.port} falhou no connect simples (DantSu)", erro)
        }

        for (rede in redesLan()) {
            try {
                enviarNaRede(dest, payload, job.copies, rede)
                return Resultado(ok = true, duplicate = false)
            } catch (erro: Exception) {
                ultimo = erro
                Log.w(TAG, "TCP ${dest.host}:${dest.port} falhou na rede $rede", erro)
            }
        }

        recentes.remove(job.jobId)
        val dica = OrigemLan.dicaForaDaRede(dest.host, OrigemLan.resumoIpv4(locais))
        return Resultado.erro(TcpPrintErros.alcance(dest.host, dest.port, ultimo, dica))
    }

    /**
     * Igual [com.dantsu.escposprinter.connection.tcp.TcpConnection.connect]:
     * `Socket().connect(InetSocketAddress(InetAddress.getByName(ip), porta), timeout)`.
     * Sem bind em IP local — no Linux/Android isso não escolhe a Wi-Fi.
     */
    private fun enviarDantSu(dest: TcpPrinterRef, payload: ByteArray, copies: Int) {
        Socket().use { socket ->
            socket.connect(
                InetSocketAddress(InetAddress.getByName(dest.host), dest.port),
                connectTimeoutMs,
            )
            escrever(socket, payload, copies)
        }
    }

    private fun enviarNaRede(dest: TcpPrinterRef, payload: ByteArray, copies: Int, rede: Network) {
        rede.socketFactory.createSocket().use { socket ->
            socket.connect(
                InetSocketAddress(InetAddress.getByName(dest.host), dest.port),
                connectTimeoutMs,
            )
            escrever(socket, payload, copies)
        }
    }

    private fun escrever(socket: Socket, payload: ByteArray, copies: Int) {
        socket.tcpNoDelay = true
        socket.soTimeout = soTimeoutMs
        socket.setSoLinger(true, 2)
        val out = socket.getOutputStream()
        repeat(copies) { out.write(payload) }
        out.flush()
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
