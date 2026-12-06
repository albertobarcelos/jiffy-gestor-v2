package br.com.nexsyn.fredy.print

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class PrintDispatcherTest {
    private val doc = PrintDocument(
        type = "ORDER",
        columns = 32,
        content = listOf(PrintContentBlock.Text("ok", null, false, null)),
    )

    @Test
    fun despachaSunmiQuandoRefInterno() {
        var sunmi = 0
        var tcp = 0
        val dispatcher = PrintDispatcher(
            tcp = { tcp += 1; PrintResultado(ok = true) },
            sunmi = { sunmi += 1; PrintResultado(ok = true) },
        )
        val r = dispatcher.imprimir(PrintJob("j1", "sunmi://inner", 1, doc))
        assertTrue(r.ok)
        assertEquals(1, sunmi)
        assertEquals(0, tcp)
    }

    @Test
    fun despachaTcpQuandoRede() {
        var sunmi = 0
        var tcp = 0
        val dispatcher = PrintDispatcher(
            tcp = { tcp += 1; PrintResultado(ok = true) },
            sunmi = { sunmi += 1; PrintResultado(ok = true) },
        )
        dispatcher.imprimir(PrintJob("j2", "tcp://10.0.0.8:9100", 1, doc))
        assertEquals(0, sunmi)
        assertEquals(1, tcp)
    }

    @Test
    fun idempotenciaPorJobId() {
        var sunmi = 0
        val dispatcher = PrintDispatcher(
            tcp = { PrintResultado.erro("tcp") },
            sunmi = { sunmi += 1; PrintResultado(ok = true) },
        )
        val a = dispatcher.imprimir(PrintJob("mesmo", "sunmi://inner", 1, doc))
        val b = dispatcher.imprimir(PrintJob("mesmo", "sunmi://inner", 1, doc))
        assertTrue(a.ok)
        assertTrue(b.ok)
        assertTrue(b.duplicate)
        assertEquals(1, sunmi)
    }
}
