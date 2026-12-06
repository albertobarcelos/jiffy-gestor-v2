package br.com.nexsyn.fredy.print

import android.net.Network
import android.util.Log
import java.net.InetSocketAddress
import java.net.Proxy
import java.net.Socket

class TcpPrintService(
    private val connectTimeoutMs: Int = 15_000,
    private val soTimeoutMs: Int = 45_000,
    private val redesLan: () -> List<Network> = { emptyList() },
) {
    fun imprimir(job: PrintJob): PrintResultado {
        val dest = TcpPrinterRefParser.parse(job.printerName)
            ?: return PrintResultado.erro("No Android a impressora precisa ser de rede (IP e porta).")

        val payload = EscPosRenderer.render(job.document)
        if (payload.isEmpty()) {
            return PrintResultado.erro("Cupom sem conteúdo para imprimir.")
        }

        val alvo = InetSocketAddress(TcpPrinterRefParser.inetAddress(dest.host), dest.port)
        var ultimo: Exception? = null

        for (rede in redesLan()) {
            try {
                enviar(rede.socketFactory.createSocket(), alvo, payload, job.copies)
                return PrintResultado(ok = true, duplicate = false)
            } catch (erro: Exception) {
                ultimo = erro
                Log.w(TAG, "TCP $alvo falhou na Wi-Fi/cabo", erro)
            }
        }

        return try {
            enviar(Socket(Proxy.NO_PROXY), alvo, payload, job.copies)
            PrintResultado(ok = true, duplicate = false)
        } catch (erro: Exception) {
            Log.w(TAG, "TCP $alvo falhou", erro)
            PrintResultado.erro(TcpPrintErros.alcance(dest.host, dest.port, ultimo ?: erro))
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

    companion object {
        private const val TAG = "FredyPrint"
    }
}
