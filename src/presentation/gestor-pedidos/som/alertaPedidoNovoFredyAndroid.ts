import { obterPonteFredyAndroid } from '@/src/infrastructure/printing/android/fredyAndroidPrintBridge'

export type ResumoNotificacaoPedidoNovo = {
  titulo: string
  texto: string
}

export function montarResumoNotificacaoPedidoNovo(input: {
  numeroVenda?: number | null
  clienteNome?: string | null
}): ResumoNotificacaoPedidoNovo {
  const numero = input.numeroVenda
  const titulo =
    numero != null && Number.isFinite(numero) ? `Pedido nº ${numero}` : 'Novo pedido'
  const texto = input.clienteNome?.trim() || 'Há um pedido novo no Fredy'
  return { titulo, texto }
}

export function ponteAlarmePedidoFredyAndroidDisponivel(): boolean {
  const ponte = obterPonteFredyAndroid()
  return typeof ponte?.iniciarAlarmePedidoNovo === 'function'
}

export function tocarSomPedidoNovoFredyAndroid(): boolean {
  const ponte = obterPonteFredyAndroid()
  if (typeof ponte?.tocarSomPedidoNovo !== 'function') return false
  try {
    ponte.tocarSomPedidoNovo()
    return true
  } catch {
    return false
  }
}

export function avisarPedidoNovoFredyAndroid(resumo: ResumoNotificacaoPedidoNovo): boolean {
  const ponte = obterPonteFredyAndroid()
  if (typeof ponte?.avisarPedidoNovo !== 'function') return false
  try {
    ponte.avisarPedidoNovo(resumo.titulo, resumo.texto)
    return true
  } catch {
    return false
  }
}

export function iniciarAlarmePedidoNovoFredyAndroid(
  resumo: ResumoNotificacaoPedidoNovo
): boolean {
  const ponte = obterPonteFredyAndroid()
  if (typeof ponte?.iniciarAlarmePedidoNovo !== 'function') return false
  try {
    ponte.iniciarAlarmePedidoNovo(resumo.titulo, resumo.texto)
    return true
  } catch {
    return false
  }
}

export function pararAlarmePedidoNovoFredyAndroid(): boolean {
  const ponte = obterPonteFredyAndroid()
  if (typeof ponte?.pararAlarmePedidoNovo !== 'function') return false
  try {
    ponte.pararAlarmePedidoNovo()
    return true
  } catch {
    return false
  }
}
