import { formatarHoraPrevisaoEntrega } from '@/src/application/mappers/PedidoDisplayMapper'
import { formatarDataEJanelaSlotDelivery } from '@/src/shared/utils/formatarJanelaSlotDelivery'
import type { FluxoPagamentoEntrega } from '@/src/domain/types/vendaDetalhe'
import type {
  CobrancaKanbanDeliveryResumo,
  VendaUnificadaDTO,
} from '../hooks/useVendasUnificadas'

/** Hora ou minutos previstos para exibição compacta no card delivery. */
export function formatarPrevisaoEntregaKanbanCard(venda: VendaUnificadaDTO): string | null {
  const previsao = venda.previsaoEntregaEm?.trim()
  if (previsao) {
    const hora = formatarHoraPrevisaoEntrega(previsao, venda.dataCriacao)
    return hora !== '—' ? hora : null
  }

  const segundos = venda.tempoTotalEstimadoSegundos
  if (segundos != null && segundos > 0) {
    const minutos = Math.round(segundos / 60)
    return minutos > 0 ? `${minutos} min` : null
  }

  return null
}

/** Data + janela do horário agendado no fuso da loja (ex.: "Hoje 30/11, 18:30 – 19:00"). */
export function formatarAgendaSlotDelivery(
  pedidoAgendado: boolean | null | undefined,
  slotInicio: string | null | undefined,
  slotFim: string | null | undefined,
  timeZone?: string | null
): string | null {
  if (!pedidoAgendado || !slotInicio) return null
  return formatarDataEJanelaSlotDelivery(slotInicio, slotFim, { timeZone })
}

/** Exibição de previsão/agenda no header do card: `agendado` ganha badge "Agenda"; `texto` é o rótulo simples de hoje. */
export type PrevisaoEntregaKanbanCardDisplay =
  | { kind: 'agendado'; label: string }
  | { kind: 'texto'; label: string }

export function resolverPrevisaoEntregaKanbanCardDisplay(
  venda: VendaUnificadaDTO,
  timeZone?: string | null
): PrevisaoEntregaKanbanCardDisplay | null {
  const agenda = formatarAgendaSlotDelivery(
    venda.pedidoAgendado,
    venda.slotInicio,
    venda.slotFim,
    timeZone
  )
  if (agenda) return { kind: 'agendado', label: agenda }

  const texto = formatarPrevisaoEntregaKanbanCard(venda)
  return texto ? { kind: 'texto', label: texto } : null
}

/** Forma de cobrança no card (antecipado vs na entrega/retirada). */
export function rotuloFormaCobrancaKanbanCard(
  tipoEntrega: string | null | undefined,
  fluxo: FluxoPagamentoEntrega | null | undefined
): string | null {
  if (!fluxo) return null
  if (fluxo === 'ja_pago') return 'Já foi pago'

  const tipo = String(tipoEntrega ?? '').trim().toLowerCase()
  if (tipo === 'retirada') return 'Cobrança na retirada'
  if (tipo === 'entrega') return 'Cobrar na entrega'
  return 'A cobrar'
}

/** Nomes dos meios de pagamento das cobranças ativas (ex.: Dinheiro, PIX). */
export function formatarFormaPagamentoKanbanCard(
  cobrancas: CobrancaKanbanDeliveryResumo[] | undefined,
  nomesMeiosPagamento: Record<string, string>
): string | null {
  if (!cobrancas?.length) return null

  const nomes: string[] = []
  const idsVistos = new Set<string>()

  for (const cobranca of cobrancas) {
    if (cobranca.status === 'cancelada') continue
    const id = String(cobranca.meioPagamentoId ?? '').trim()
    if (!id || idsVistos.has(id)) continue
    idsVistos.add(id)
    const nome = nomesMeiosPagamento[id]?.trim()
    if (nome) nomes.push(nome)
  }

  return nomes.length > 0 ? nomes.join(', ') : null
}
