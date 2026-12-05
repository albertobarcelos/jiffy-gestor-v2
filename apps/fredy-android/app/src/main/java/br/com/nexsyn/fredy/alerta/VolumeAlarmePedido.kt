package br.com.nexsyn.fredy.alerta

/** Se o canal de alarme/notificação está no mudo, sobe para ~70% — kiosk POS costuma vir com mídia em 0. */
object VolumeAlarmePedido {
    fun volumeSeMudo(atual: Int, max: Int): Int? {
        if (atual > 0 || max <= 0) return null
        return (max * 7 / 10).coerceAtLeast(1)
    }
}
