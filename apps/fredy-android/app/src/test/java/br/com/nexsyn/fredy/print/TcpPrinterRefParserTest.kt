package br.com.nexsyn.fredy.print

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class TcpPrinterRefParserTest {
    @Test
    fun parseiaTcpComIpEPorta() {
        val ref = TcpPrinterRefParser.parse("tcp://192.168.1.50:9100")
        assertEquals("192.168.1.50", ref?.host)
        assertEquals(9100, ref?.port)
    }

    @Test
    fun respeitaPortaDiferenteDe9100() {
        val ref = TcpPrinterRefParser.parse("tcp://10.0.0.8:9101")
        assertEquals("10.0.0.8", ref?.host)
        assertEquals(9101, ref?.port)
        val hostPorta = TcpPrinterRefParser.parse("192.168.0.10:4000")
        assertEquals(4000, hostPorta?.port)
    }

    @Test
    fun assumePorta9100ParaIpPuro() {
        val ref = TcpPrinterRefParser.parse("10.0.0.8")
        assertEquals("10.0.0.8", ref?.host)
        assertEquals(9100, ref?.port)
    }

    @Test
    fun recusaPrefixoTcpVazioEOctetoInvalido() {
        assertNull(TcpPrinterRefParser.parse("tcp://"))
        assertNull(TcpPrinterRefParser.parse("999.1.1.1"))
        assertNull(TcpPrinterRefParser.parse("tcp://192.168.1.300:9100"))
        assertNull(TcpPrinterRefParser.parse("EPSON TM-T20"))
        assertNull(TcpPrinterRefParser.parse("sunmi://inner"))
        assertNull(TcpPrinterRefParser.parse("192.168.1.0001"))
    }

    @Test
    fun inetAddressIpv4NaoDependeDeDns() {
        val addr = TcpPrinterRefParser.inetAddress("192.168.1.50")
        assertEquals("192.168.1.50", addr.hostAddress)
        assertEquals(false, addr.isLoopbackAddress)
    }
}
