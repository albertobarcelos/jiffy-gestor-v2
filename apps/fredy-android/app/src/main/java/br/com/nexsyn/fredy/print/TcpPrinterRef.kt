package br.com.nexsyn.fredy.print

data class TcpPrinterRef(val host: String, val port: Int)

object TcpPrinterRefParser {
    fun parse(ref: String): TcpPrinterRef? {
        val trimmed = ref.trim()
        if (trimmed.isEmpty()) return null

        Regex("^tcp://([^:/]+):(\\d{1,5})$", RegexOption.IGNORE_CASE).matchEntire(trimmed)?.let { m ->
            val port = portaValida(m.groupValues[2]) ?: return null
            val host = m.groupValues[1]
            if (host.contains('.') && host.first().isDigit() && !ipv4Valido(host)) return null
            return TcpPrinterRef(host, port)
        }

        Regex("^(\\d{1,3}(?:\\.\\d{1,3}){3}):(\\d{1,5})$").matchEntire(trimmed)?.let { m ->
            val port = portaValida(m.groupValues[2]) ?: return null
            if (!ipv4Valido(m.groupValues[1])) return null
            return TcpPrinterRef(m.groupValues[1], port)
        }

        Regex("^(\\d{1,3}(?:\\.\\d{1,3}){3})$").matchEntire(trimmed)?.let { m ->
            if (!ipv4Valido(m.groupValues[1])) return null
            return TcpPrinterRef(m.groupValues[1], 9100)
        }

        return null
    }

    internal fun ipv4Valido(host: String): Boolean {
        val partes = host.split('.')
        if (partes.size != 4) return false
        return partes.all { p ->
            p.matches(Regex("^\\d{1,3}$")) && p.toInt() in 0..255
        }
    }

    /** IPv4 literal, sem DNS — no 4G o resolver às vezes segura o connect. */
    fun inetAddress(host: String): java.net.InetAddress {
        if (ipv4Valido(host)) {
            val partes = host.split('.')
            return java.net.InetAddress.getByAddress(
                host,
                ByteArray(4) { i -> partes[i].toInt().toByte() },
            )
        }
        return java.net.InetAddress.getByName(host)
    }

    private fun portaValida(raw: String): Int? {
        val port = raw.toIntOrNull() ?: return null
        return port.takeIf { it in 1..65535 }
    }
}
