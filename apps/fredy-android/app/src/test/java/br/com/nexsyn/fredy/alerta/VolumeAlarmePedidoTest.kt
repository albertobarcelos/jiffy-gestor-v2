package br.com.nexsyn.fredy.alerta

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class VolumeAlarmePedidoTest {
    @Test
    fun sobeQuandoMudo() {
        assertEquals(7, VolumeAlarmePedido.volumeSeMudo(0, 10))
        assertEquals(1, VolumeAlarmePedido.volumeSeMudo(0, 1))
    }

    @Test
    fun naoMexeSeJaTemVolume() {
        assertNull(VolumeAlarmePedido.volumeSeMudo(3, 10))
        assertNull(VolumeAlarmePedido.volumeSeMudo(0, 0))
    }
}
