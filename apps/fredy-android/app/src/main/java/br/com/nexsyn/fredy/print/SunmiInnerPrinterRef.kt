package br.com.nexsyn.fredy.print

object SunmiInnerPrinterRef {
    const val VALOR = "sunmi://inner"

    fun combina(ref: String): Boolean = ref.trim().equals(VALOR, ignoreCase = true)
}
