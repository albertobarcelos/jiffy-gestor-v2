package br.com.nexsyn.fredy.print

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetAddress

class OrigemLanTest {
    @Test
    fun mesmaSubrede24() {
        val local = OrigemLan.ipv4Bytes("192.168.0.126")!!
        val dest = OrigemLan.ipv4Bytes("192.168.0.125")!!
        assertTrue(OrigemLan.mesmaRede(local, dest, 24))
        assertFalse(OrigemLan.mesmaRede(local, OrigemLan.ipv4Bytes("192.168.1.125")!!, 24))
    }

    @Test
    fun escolheIpLocalDaMesmaRede() {
        val wifi = InetAddress.getByAddress("192.168.0.50", OrigemLan.ipv4Bytes("192.168.0.50"))
        val celular = InetAddress.getByAddress("10.2.0.8", OrigemLan.ipv4Bytes("10.2.0.8"))
        val locais = listOf(
            EnderecoLocalLan(celular, 8),
            EnderecoLocalLan(wifi, 24),
        )
        val escolhidos = OrigemLan.ipv4NaMesmaRede("192.168.0.125", locais)
        assertEquals(listOf(wifi), escolhidos)
    }

    @Test
    fun dicaQuandoSoTem4g() {
        val dica = OrigemLan.dicaForaDaRede("192.168.0.125", "10.2.0.8")
        assertTrue(dica!!.contains("fora da rede"))
        assertTrue(dica.contains("10.2.0.8"))
    }
}
