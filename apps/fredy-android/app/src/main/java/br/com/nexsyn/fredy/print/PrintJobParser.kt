package br.com.nexsyn.fredy.print

import org.json.JSONArray
import org.json.JSONObject

object PrintJobParser {
    fun parse(json: String): PrintJob {
        val root = JSONObject(json)
        val jobId = root.optString("jobId").trim()
        val printerName = root.optString("printerName").trim()
        require(jobId.isNotEmpty()) { "jobId vazio" }
        require(printerName.isNotEmpty()) { "printerName vazio" }

        val document = root.getJSONObject("document")
        val content = document.optJSONArray("content") ?: JSONArray()
        require(content.length() > 0) { "documento sem conteúdo" }

        return PrintJob(
            jobId = jobId,
            printerName = printerName,
            copies = root.optInt("copies", 1).coerceIn(1, 20),
            document = PrintDocument(
                type = document.optString("type", "ORDER"),
                columns = document.optInt("columns", 48).coerceIn(32, 64),
                content = (0 until content.length()).map { i ->
                    bloco(content.getJSONObject(i))
                },
            ),
        )
    }

    private fun bloco(o: JSONObject): PrintContentBlock {
        val tipo = o.optString("type")
        val bold = o.optBoolean("bold", false)
        val size = o.optString("size").ifBlank { null }
        val align = o.optString("align").ifBlank { null }
        return when (tipo) {
            "text" -> PrintContentBlock.Text(o.optString("text"), align, bold, size)
            "item" -> PrintContentBlock.Item(o.optDouble("quantity", 1.0), o.optString("name"), bold, size)
            "row" -> PrintContentBlock.Row(o.optString("left"), o.optString("right"), bold, size)
            "divider" -> PrintContentBlock.Divider(o.optString("style").ifBlank { null })
            "feed" -> PrintContentBlock.Feed(o.optInt("lines", 1), o.optInt("dots", 0))
            "cut" -> PrintContentBlock.Cut
            "qrcode" -> PrintContentBlock.QrCode(o.optString("data"), o.optInt("moduleSize", 4).coerceIn(2, 16))
            "image" -> PrintContentBlock.Image(o.optString("data"), align)
            else -> PrintContentBlock.Text(o.optString("text"), align, bold, size)
        }
    }
}
