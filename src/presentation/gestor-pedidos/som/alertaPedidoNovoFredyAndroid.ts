import { canalSeloOrigem } from '@/src/domain/policies/pedido/origemCanalMarketplace'
import { obterPonteFredyAndroid } from '@/src/infrastructure/printing/android/fredyAndroidPrintBridge'
import {
  nomeClienteCurtoKanban,
  rotuloTipoAtendimentoKanban,
  tipoAtendimentoKanban,
} from '@/src/presentation/components/features/kanban/utils/kanbanPedidoIdentidade'
import { transformarParaReal } from '@/src/shared/utils/formatters'

export type ResumoNotificacaoPedidoNovo = {
  titulo: string
  texto: string
}

function rotuloCanalNotificacao(origem: string | null | undefined): string | null {
  const canal = canalSeloOrigem(origem)
  if (canal === 'IFOOD') return 'iFood'
  if (canal === 'AIQFOME') return 'Aiqfome'
  if (canal === 'JIFFY_DELIVERY') return 'Jiffy'
  return null
}

/** Mesma leitura do card da lista: número, nome curto, tipo, valor e canal. */
export function montarResumoNotificacaoPedidoNovo(input: {
  numeroVenda?: number | null
  clienteNome?: string | null
  tipoAtendimento?: string | null
  valorFinal?: number | null
  origem?: string | null
}): ResumoNotificacaoPedidoNovo {
  const nome = nomeClienteCurtoKanban(input.clienteNome)
  const nomeOk = nome !== '—' ? nome : null
  const numero = input.numeroVenda
  const temNumero = numero != null && Number.isFinite(numero)
  const titulo = temNumero
    ? nomeOk
      ? `${numero} · ${nomeOk}`
      : `Pedido ${numero}`
    : (nomeOk ?? 'Novo pedido')

  const tipoTxt =
    input.tipoAtendimento !== undefined
      ? rotuloTipoAtendimentoKanban(tipoAtendimentoKanban(input.tipoAtendimento))
      : null
  const valor = input.valorFinal
  const valorTxt = valor != null && Number.isFinite(valor) ? transformarParaReal(valor) : null
  const texto =
    [tipoTxt, valorTxt, rotuloCanalNotificacao(input.origem)].filter(Boolean).join(' · ') ||
    'Há um pedido novo no Fredy'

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
