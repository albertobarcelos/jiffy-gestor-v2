package br.com.nexsyn.fredy.print

data class PrintResultado(
    val ok: Boolean,
    val duplicate: Boolean = false,
    val mensagem: String? = null,
) {
    fun toJson(): String {
        val msg = mensagem?.replace("\\", "\\\\")?.replace("\"", "\\\"")
        return buildString {
            append("{")
            append("\"ok\":").append(ok)
            append(",\"duplicate\":").append(duplicate)
            if (msg != null) append(",\"mensagem\":\"").append(msg).append("\"")
            append("}")
        }
    }

    companion object {
        fun erro(mensagem: String) = PrintResultado(ok = false, mensagem = mensagem)
    }
}
