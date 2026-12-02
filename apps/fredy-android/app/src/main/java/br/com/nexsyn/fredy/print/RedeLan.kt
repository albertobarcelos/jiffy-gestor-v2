package br.com.nexsyn.fredy.print

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

/**
 * Wi-Fi e cabo. No Android, bind em IP local NÃO escolhe a interface (no Windows sim).
 * A forma estável é o [Network] da ConnectivityManager, inclusive via requestNetwork.
 */
object RedeLan {
    fun listarOuPedir(context: Context, esperaMs: Long = 2_500): List<Network> {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return emptyList()
        val ja = listar(cm)
        if (ja.isNotEmpty()) return ja
        return listOfNotNull(
            pedir(cm, NetworkCapabilities.TRANSPORT_WIFI, esperaMs),
            pedir(cm, NetworkCapabilities.TRANSPORT_ETHERNET, esperaMs),
        )
    }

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

    private fun pedir(cm: ConnectivityManager, transporte: Int, esperaMs: Long): Network? {
        val latch = CountDownLatch(1)
        val holder = AtomicReference<Network>()
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                holder.compareAndSet(null, network)
                latch.countDown()
            }
        }
        val pedido = NetworkRequest.Builder()
            .addTransportType(transporte)
            .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()
        return try {
            cm.requestNetwork(pedido, callback)
            latch.await(esperaMs, TimeUnit.MILLISECONDS)
            holder.get()
        } catch (_: Exception) {
            null
        } finally {
            runCatching { cm.unregisterNetworkCallback(callback) }
        }
    }
}
