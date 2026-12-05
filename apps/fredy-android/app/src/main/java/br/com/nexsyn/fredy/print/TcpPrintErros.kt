package br.com.nexsyn.fredy.print

import java.net.ConnectException
import java.net.NoRouteToHostException
import java.net.SocketTimeoutException
import java.net.UnknownHostException

object TcpPrintErros {
    fun alcance(host: String, port: Int, causa: Throwable?): String {
        val detalhe = when (causa) {
            is SocketTimeoutException -> "Tempo esgotado."
            is NoRouteToHostException -> "Sem rota até a impressora."
            is ConnectException -> "Conexão recusada."
            is UnknownHostException -> "IP não encontrado."
            else -> null
        }
        return buildString {
            append("Não deu para alcançar $host:$port.")
            if (detalhe != null) append(" $detalhe")
            append(" Confira o IP, a porta e a permissão Dispositivos por perto.")
        }
    }
}
