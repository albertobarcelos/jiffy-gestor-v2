package br.com.nexsyn.fredy.print

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities

/** Wi-Fi e cabo já conectados. O socket que imprimiu usa a rede desta lista. */
object RedeLan {
    fun listar(context: Context): List<Network> {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return emptyList()
        return listar(cm)
    }

    fun listar(cm: ConnectivityManager): List<Network> {
        val candidatos = LinkedHashMap<Network, Int>()

        fun considerar(network: Network?) {
            if (network == null) return
            val caps = cm.getNetworkCapabilities(network) ?: return
            val prioridade = when {
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> 0
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> 1
                else -> return
            }
            val atual = candidatos[network]
            if (atual == null || prioridade < atual) candidatos[network] = prioridade
        }

        considerar(cm.activeNetwork)
        @Suppress("DEPRECATION")
        for (network in cm.allNetworks) considerar(network)

        return candidatos.entries.sortedBy { it.value }.map { it.key }
    }
}
