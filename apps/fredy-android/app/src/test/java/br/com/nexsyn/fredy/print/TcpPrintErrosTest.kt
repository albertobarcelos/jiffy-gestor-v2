package br.com.nexsyn.fredy.print

import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.ConnectException
import java.net.SocketTimeoutException

class TcpPrintErrosTest {
    @Test
    fun mensagemIncluiAlvoEDicaDeLan() {
        val msg = TcpPrintErros.alcance(
            "10.0.0.8",
            9101,
            SocketTimeoutException("timeout"),
            "Este aparelho está em 100.64.0.1, fora da rede de 10.0.0.8.",
        )
        assertTrue(msg.contains("10.0.0.8:9101"))
        assertTrue(msg.contains("Tempo esgotado."))
        assertTrue(msg.contains("100.64.0.1"))
        assertTrue(msg.contains("4G"))
    }

    @Test
    fun conexaoRecusada() {
        val msg = TcpPrintErros.alcance("192.168.0.10", 9100, ConnectException("refused"))
        assertTrue(msg.contains("Conexão recusada."))
    }
}
