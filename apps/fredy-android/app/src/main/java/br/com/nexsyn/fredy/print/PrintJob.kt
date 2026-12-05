package br.com.nexsyn.fredy.print

data class PrintJob(
    val jobId: String,
    val printerName: String,
    val copies: Int,
    val document: PrintDocument,
)

data class PrintDocument(
    val type: String,
    val columns: Int,
    val content: List<PrintContentBlock>,
)

sealed class PrintContentBlock {
    data class Text(
        val text: String,
        val align: String?,
        val bold: Boolean,
        val size: String?,
    ) : PrintContentBlock()

    data class Item(
        val quantity: Double,
        val name: String,
        val bold: Boolean,
        val size: String?,
    ) : PrintContentBlock()

    data class Row(
        val left: String,
        val right: String,
        val bold: Boolean,
        val size: String?,
    ) : PrintContentBlock()

    data class Divider(val style: String?) : PrintContentBlock()

    data class Feed(val lines: Int, val dots: Int) : PrintContentBlock()

    data object Cut : PrintContentBlock()

    data class QrCode(val data: String, val moduleSize: Int) : PrintContentBlock()

    data class Image(val data: String, val align: String?) : PrintContentBlock()
}
