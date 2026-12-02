package br.com.nexsyn.fredy.print

import java.net.Inet4Address
import java.net.InetAddress
import java.net.NetworkInterface

data class EnderecoLocalLan(
    val address: InetAddress,
    val prefix: Int,
)

/**
 * IPv4 deste aparelho na mesma rede da impressora. No celular o socket
 * sem bind sai no 4G; no Windows o SO já escolhe o 192.168.0.x.
 */
object OrigemLan {
    fun listarIpv4(): List<EnderecoLocalLan> {
        val out = mutableListOf<EnderecoLocalLan>()
        val en = NetworkInterface.getNetworkInterfaces() ?: return out
        for (ni in en.toList()) {
            if (!ni.isUp || ni.isLoopback) continue
            for (ifa in ni.interfaceAddresses) {
                val addr = ifa.address as? Inet4Address ?: continue
                out.add(EnderecoLocalLan(addr, ifa.networkPrefixLength.toInt()))
            }
        }
        return out
    }

    fun ipv4NaMesmaRede(
        destHost: String,
        locais: List<EnderecoLocalLan> = listarIpv4(),
    ): List<InetAddress> {
        val dest = ipv4Bytes(destHost) ?: return emptyList()
        return locais.mapNotNull { local ->
            val bytes = local.address.address
            if (bytes.size != 4) return@mapNotNull null
            if (!mesmaRede(bytes, dest, local.prefix)) return@mapNotNull null
            local.address
        }
    }

    fun resumoIpv4(locais: List<EnderecoLocalLan> = listarIpv4()): String =
        locais.mapNotNull { it.address.hostAddress }.distinct().joinToString(", ")

    fun dicaForaDaRede(destHost: String, resumoLocais: String): String? {
        if (resumoLocais.isBlank()) return "Nenhuma rede local visível neste aparelho."
        val dest = ipv4Bytes(destHost) ?: return "Redes deste aparelho: $resumoLocais."
        val algumNaRede = resumoLocais.split(',').map { it.trim() }.any { local ->
            val bytes = ipv4Bytes(local) ?: return@any false
            mesmaRede(bytes, dest, 24)
        }
        return if (algumNaRede) {
            "Redes deste aparelho: $resumoLocais."
        } else {
            "Este aparelho está em $resumoLocais, fora da rede de $destHost."
        }
    }

    fun mesmaRede(local: ByteArray, dest: ByteArray, prefix: Int): Boolean {
        if (local.size != 4 || dest.size != 4) return false
        val bits = prefix.coerceIn(0, 32)
        val fullBytes = bits / 8
        val rem = bits % 8
        for (i in 0 until fullBytes) {
            if (local[i] != dest[i]) return false
        }
        if (rem == 0) return true
        val mask = (0xFF shl (8 - rem)) and 0xFF
        return (local[fullBytes].toInt() and 0xFF and mask) ==
            (dest[fullBytes].toInt() and 0xFF and mask)
    }

    fun ipv4Bytes(host: String): ByteArray? {
        val partes = host.trim().split('.')
        if (partes.size != 4) return null
        val bytes = ByteArray(4)
        for (i in 0..3) {
            val n = partes[i].toIntOrNull() ?: return null
            if (n !in 0..255) return null
            bytes[i] = n.toByte()
        }
        return bytes
    }
}
