package br.com.nexsyn.fredy.print

import java.net.ConnectException
import java.net.NoRouteToHostException
import java.net.SocketTimeoutException
import java.net.UnknownHostException

object TcpPrintErros {
    fun alcance(host: String, port: Int, causa: Throwable?, dicaRede: String? = null): String {
        val alvo = "$host:$port"
        val detalhe = when (causa) {
            is SocketTimeoutException -> "Tempo esgotado."
            is NoRouteToHostException -> "Sem rota até a impressora."
            is ConnectException -> "Conexão recusada."
            is UnknownHostException -> "IP não encontrado."
            else -> null
        }
        return buildString {
            append("Não deu para alcançar $alvo.")
            if (detalhe != null) append(" $detalhe")
            if (!dicaRede.isNullOrBlank()) append(" $dicaRede")
            append(" Confira o IP e a porta, e se o aparelho está na mesma Wi-Fi da impressora — não no 4G.")
        }
    }
}
