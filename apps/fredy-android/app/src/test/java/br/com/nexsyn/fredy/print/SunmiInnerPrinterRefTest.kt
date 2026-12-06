package br.com.nexsyn.fredy.print

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SunmiInnerPrinterRefTest {
    @Test
    fun reconheceRefCanonico() {
        assertTrue(SunmiInnerPrinterRef.combina("sunmi://inner"))
        assertTrue(SunmiInnerPrinterRef.combina("  SUNMI://INNER  "))
    }

    @Test
    fun recusaTcpESpooler() {
        assertFalse(SunmiInnerPrinterRef.combina("tcp://192.168.0.10:9100"))
        assertFalse(SunmiInnerPrinterRef.combina("EPSON TM-T20"))
        assertFalse(SunmiInnerPrinterRef.combina(""))
    }
}
