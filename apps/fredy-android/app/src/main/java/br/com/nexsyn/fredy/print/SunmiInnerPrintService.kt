package br.com.nexsyn.fredy.print

import android.content.Context
import android.util.Log
import com.sunmi.printerx.PrinterSdk
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

class SunmiInnerPrintService(
    private val context: Context,
    private val bindTimeoutMs: Long = 8_000,
) {
    private val lock = Any()
    private val impressora = AtomicReference<PrinterSdk.Printer?>(null)
    @Volatile private var bindIniciado = false
    @Volatile private var bindFalhou: String? = null

    fun preparar() {
        garantirBind(timeoutMs = 0)
    }

    fun imprimir(job: PrintJob): PrintResultado {
        val payload = EscPosRenderer.render(
            job.document,
            EscPosRenderer.Opcoes(maxRasterPx = 384, cortarPapel = false),
        )
        if (payload.isEmpty()) {
            return PrintResultado.erro("Cupom sem conteúdo para imprimir.")
        }

        val printer = obterImpressora()
            ?: return PrintResultado.erro(
                bindFalhou
                    ?: "Este aparelho não tem impressora Sunmi interna. Vincule uma térmica de rede (IP e porta).",
            )

        val statusErro = statusBloqueante(printer)
        if (statusErro != null) return PrintResultado.erro(statusErro)

        return try {
            repeat(job.copies) {
                printer.commandApi().sendEscCommand(payload)
            }
            PrintResultado(ok = true, duplicate = false)
        } catch (erro: Exception) {
            Log.w(TAG, "PrinterX falhou", erro)
            PrintResultado.erro(erro.message?.trim().takeUnless { it.isNullOrEmpty() }
                ?: "Não foi possível imprimir na impressora do aparelho.")
        }
    }

    private fun obterImpressora(): PrinterSdk.Printer? {
        impressora.get()?.let { return it }
        garantirBind(bindTimeoutMs)
        return impressora.get()
    }

    private fun garantirBind(timeoutMs: Long) {
        synchronized(lock) {
            if (impressora.get() != null) return
            if (!bindIniciado) {
                bindIniciado = true
                iniciarPrinterX()
            }
        }
        if (timeoutMs <= 0) return
        val deadline = System.nanoTime() + TimeUnit.MILLISECONDS.toNanos(timeoutMs)
        while (impressora.get() == null && System.nanoTime() < deadline) {
            Thread.sleep(40)
        }
    }

    private fun iniciarPrinterX() {
        val latch = CountDownLatch(1)
        try {
            PrinterSdk.getInstance().getPrinter(
                context.applicationContext,
                object : PrinterSdk.PrinterListen {
                    override fun onDefPrinter(printer: PrinterSdk.Printer?) {
                        if (printer != null) impressora.compareAndSet(null, printer)
                        latch.countDown()
                    }

                    override fun onPrinters(printers: MutableList<PrinterSdk.Printer>?) {
                        if (impressora.get() == null && !printers.isNullOrEmpty()) {
                            impressora.compareAndSet(null, printers[0])
                        }
                        latch.countDown()
                    }
                },
            )
        } catch (erro: Exception) {
            bindFalhou = "Não foi possível ligar a impressora Sunmi deste aparelho."
            Log.w(TAG, "PrinterX getPrinter", erro)
            latch.countDown()
        }
        try {
            latch.await(1, TimeUnit.SECONDS)
        } catch (_: InterruptedException) {
            Thread.currentThread().interrupt()
        }
        if (impressora.get() == null && bindFalhou == null) {
            bindFalhou = "A impressora do aparelho não respondeu. Confira o papel e tente de novo."
        }
    }

    private fun statusBloqueante(printer: PrinterSdk.Printer): String? {
        return try {
            when (printer.queryApi().status?.name) {
                "ERR_PAPER_OUT" -> "Sem papel na impressora do aparelho."
                "ERR_COVER", "ERR_COVER_INCOMPLETE" ->
                    "Tampa da impressora aberta."
                "ERR_PRINTER_HOT", "ERR_MOTOR_HOT" ->
                    "Impressora do aparelho esquenta. Espere esfriar e tente de novo."
                "OFFLINE", "COMM" ->
                    "Impressora do aparelho offline. Feche e abra o Fredy."
                else -> null
            }
        } catch (erro: Exception) {
            Log.w(TAG, "status PrinterX", erro)
            null
        }
    }

    companion object {
        private const val TAG = "FredyPrint"
    }
}
