package br.com.nexsyn.fredy.print

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel
import java.io.ByteArrayOutputStream
import java.nio.charset.Charset

object EscPosRenderer {
    data class Opcoes(
        val maxRasterPx: Int = 576,
        val cortarPapel: Boolean = true,
    )

    private val INIT = byteArrayOf(0x1B, 0x40)
    /** ESC t 2 = CP850 nas térmicas ESC/POS comuns (Bematech etc.). */
    private val SEL_CP850 = byteArrayOf(0x1B, 0x74, 0x02)
    private val LF = byteArrayOf(0x0A)
    private val CUT = byteArrayOf(0x1D, 0x56, 0x41, 0x03)
    private val CP850: Charset = Charset.forName("IBM850")
    private const val MAX_IMAGEM_BYTES = 256 * 1024
    private const val MAX_IMAGEM_ALTURA = 800

    fun render(document: PrintDocument, opcoes: Opcoes = Opcoes()): ByteArray {
        val out = ByteArrayOutputStream()
        out.write(INIT)
        out.write(SEL_CP850)
        document.content.forEach { bloco ->
            out.write(renderBlock(bloco, document.columns, opcoes))
        }
        return out.toByteArray()
    }

    private fun String.escPos(): ByteArray = toByteArray(CP850)

    private fun renderBlock(bloco: PrintContentBlock, columns: Int, opcoes: Opcoes): ByteArray {
        val out = ByteArrayOutputStream()
        when (bloco) {
            is PrintContentBlock.Text -> {
                aplicarEstilo(out, bloco.align, bloco.bold, bloco.size)
                out.write(bloco.text.escPos())
                out.write(LF)
                resetEstilo(out)
            }
            is PrintContentBlock.Item -> {
                val qtd = if (bloco.quantity % 1.0 == 0.0) {
                    bloco.quantity.toInt().toString()
                } else {
                    bloco.quantity.toString()
                }
                aplicarEstilo(out, "left", bloco.bold, bloco.size)
                out.write("$qtd x ${bloco.name}".escPos())
                out.write(LF)
                resetEstilo(out)
            }
            is PrintContentBlock.Row -> {
                aplicarEstilo(out, "left", bloco.bold, bloco.size)
                out.write(linhaDuasColunas(bloco.left, bloco.right, columns).escPos())
                out.write(LF)
                resetEstilo(out)
            }
            is PrintContentBlock.Divider -> {
                val ch = if (bloco.style == "double") '=' else '-'
                out.write(ch.toString().repeat(columns).toByteArray())
                out.write(LF)
            }
            is PrintContentBlock.Feed -> {
                val linhas = if (bloco.lines > 0) bloco.lines else 1
                repeat(linhas) { out.write(LF) }
            }
            PrintContentBlock.Cut -> {
                if (opcoes.cortarPapel) out.write(CUT)
                else repeat(4) { out.write(LF) }
            }
            is PrintContentBlock.QrCode -> {
                out.write(byteArrayOf(0x1B, 0x61, 0x01))
                out.write(qrRaster(bloco.data, bloco.moduleSize, opcoes.maxRasterPx))
                out.write(LF)
                out.write(byteArrayOf(0x1B, 0x61, 0x00))
            }
            is PrintContentBlock.Image -> {
                val bmp = decodificarImagem(bloco.data) ?: return ByteArray(0)
                if (bloco.align == "center") out.write(byteArrayOf(0x1B, 0x61, 0x01))
                out.write(bitmapRaster(bmp, opcoes.maxRasterPx))
                out.write(LF)
                out.write(byteArrayOf(0x1B, 0x61, 0x00))
                if (!bmp.isRecycled) bmp.recycle()
            }
        }
        return out.toByteArray()
    }

    private fun aplicarEstilo(out: ByteArrayOutputStream, align: String?, bold: Boolean, size: String?) {
        val a = when (align) {
            "center" -> 1
            "right" -> 2
            else -> 0
        }
        out.write(byteArrayOf(0x1B, 0x61, a.toByte()))
        out.write(byteArrayOf(0x1B, 0x45, if (bold) 1 else 0))
        val sizeByte = when (size) {
            "small" -> 0x00
            "double", "double-b" -> 0x11
            else -> 0x00
        }
        if (size == "double-b") out.write(byteArrayOf(0x1B, 0x4D, 0x01))
        out.write(byteArrayOf(0x1D, 0x21, sizeByte.toByte()))
    }

    private fun resetEstilo(out: ByteArrayOutputStream) {
        out.write(byteArrayOf(0x1B, 0x4D, 0x00))
        out.write(byteArrayOf(0x1D, 0x21, 0x00))
        out.write(byteArrayOf(0x1B, 0x45, 0x00))
        out.write(byteArrayOf(0x1B, 0x61, 0x00))
    }

    private fun linhaDuasColunas(left: String, right: String, columns: Int): String {
        if (left.length + right.length >= columns) {
            return (left.take(columns - right.length.coerceAtMost(columns)) + right).take(columns)
        }
        val gap = columns - left.length - right.length
        return left + " ".repeat(gap) + right
    }

    private fun decodificarImagem(data: String): Bitmap? {
        val raw = data.substringAfter("base64,", data)
        val bytes = runCatching { Base64.decode(raw, Base64.DEFAULT) }.getOrNull() ?: return null
        if (bytes.isEmpty() || bytes.size > MAX_IMAGEM_BYTES) return null
        val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return null
        if (bmp.height <= MAX_IMAGEM_ALTURA) return bmp
        val altura = MAX_IMAGEM_ALTURA
        val largura = (bmp.width * altura / bmp.height).coerceAtLeast(1)
        val scaled = Bitmap.createScaledBitmap(bmp, largura, altura, true)
        if (scaled !== bmp && !bmp.isRecycled) bmp.recycle()
        return scaled
    }

    private fun qrRaster(data: String, moduleSize: Int, maxRasterPx: Int): ByteArray {
        if (data.isBlank()) return ByteArray(0)
        val hints = mapOf(
            EncodeHintType.ERROR_CORRECTION to ErrorCorrectionLevel.M,
            EncodeHintType.MARGIN to 1,
        )
        val size = (moduleSize * 24).coerceIn(80, 240)
        val matrix = QRCodeWriter().encode(data, BarcodeFormat.QR_CODE, size, size, hints)
        val bmp = Bitmap.createBitmap(matrix.width, matrix.height, Bitmap.Config.ARGB_8888)
        for (x in 0 until matrix.width) {
            for (y in 0 until matrix.height) {
                bmp.setPixel(x, y, if (matrix.get(x, y)) 0xFF000000.toInt() else 0xFFFFFFFF.toInt())
            }
        }
        val bytes = bitmapRaster(bmp, maxRasterPx)
        bmp.recycle()
        return bytes
    }

    private fun bitmapRaster(src: Bitmap, maxRasterPx: Int): ByteArray {
        val teto = maxRasterPx.coerceIn(384, 576)
        val width = src.width.coerceAtMost(teto)
        val height = if (src.width <= teto) {
            src.height.coerceAtMost(MAX_IMAGEM_ALTURA)
        } else {
            (src.height * width / src.width).coerceAtLeast(1).coerceAtMost(MAX_IMAGEM_ALTURA)
        }
        val bmp = if (src.width == width && src.height == height) {
            src
        } else {
            Bitmap.createScaledBitmap(src, width, height, true)
        }
        val bytesPerRow = (width + 7) / 8
        val raster = ByteArray(bytesPerRow * height)
        for (y in 0 until height) {
            for (x in 0 until width) {
                val pixel = bmp.getPixel(x, y)
                val r = (pixel shr 16) and 0xFF
                val g = (pixel shr 8) and 0xFF
                val b = pixel and 0xFF
                val dark = (r + g + b) / 3 < 160
                if (dark) {
                    val byteIndex = y * bytesPerRow + x / 8
                    raster[byteIndex] = (raster[byteIndex].toInt() or (0x80 shr (x % 8))).toByte()
                }
            }
        }
        val xL = bytesPerRow and 0xFF
        val xH = (bytesPerRow shr 8) and 0xFF
        val yL = height and 0xFF
        val yH = (height shr 8) and 0xFF
        val header = byteArrayOf(0x1D, 0x76, 0x30, 0x00, xL.toByte(), xH.toByte(), yL.toByte(), yH.toByte())
        if (bmp !== src && !bmp.isRecycled) bmp.recycle()
        return header + raster
    }
}
