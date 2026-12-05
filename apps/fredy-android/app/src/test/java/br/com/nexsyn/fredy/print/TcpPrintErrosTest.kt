package br.com.nexsyn.fredy.print

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.ConnectException
import java.net.SocketTimeoutException

class TcpPrintErrosTest {
    @Test
    fun mensagemIncluiAlvoEPermissao() {
        val msg = TcpPrintErros.alcance("192.168.0.125", 9101, SocketTimeoutException("timeout"))
        assertTrue(msg.contains("192.168.0.125:9101"))
        assertTrue(msg.contains("Tempo esgotado."))
        assertTrue(msg.contains("Dispositivos por perto"))
        assertFalse(msg.contains("4G"))
    }

    @Test
    fun conexaoRecusada() {
        val msg = TcpPrintErros.alcance("192.168.0.10", 9100, ConnectException("refused"))
        assertTrue(msg.contains("Conexão recusada."))
    }
}
