package br.com.nexsyn.fredy.print

import java.util.concurrent.ConcurrentHashMap

class PrintDispatcher(
    private val tcp: (PrintJob) -> PrintResultado,
    private val sunmi: (PrintJob) -> PrintResultado,
) {
    private val recentes = ConcurrentHashMap<String, Long>()

    fun imprimir(job: PrintJob): PrintResultado {
        val agora = System.currentTimeMillis()
        limparVelhos(agora)
        if (recentes.putIfAbsent(job.jobId, agora) != null) {
            return PrintResultado(ok = true, duplicate = true)
        }

        val resultado = if (SunmiInnerPrinterRef.combina(job.printerName)) {
            sunmi(job)
        } else {
            tcp(job)
        }
        if (!resultado.ok) recentes.remove(job.jobId)
        return resultado
    }

    private fun limparVelhos(agora: Long) {
        val limite = agora - 2 * 60_000
        recentes.entries.removeIf { it.value < limite }
    }
}
