import type { MeioPagamento } from '@/src/domain/entities/MeioPagamento'
import type { TipoAtendimentoDelivery } from '@/src/domain/types/vendaDetalhe'

export type FiltroListagemMeiosPedidoManual = {
  ativo?: boolean
  ativoEntregaDelivery?: boolean
  ativoRetiradaDelivery?: boolean
}

/**
 * Pedido balcão no Gestor: coluna Terminal (`ativo` / POS Ativo).
 * Entrega e retirada não entram nesse critério.
 */
export function meioVisivelNoPedidoBalcao(meio: MeioPagamento): boolean {
  return meio.isAtivo()
}

/**
 * Pedido delivery no Gestor: só o canal do tipo (entrega ou retirada).
 * Sem tipo (balcão): só meios com Terminal ativo.
 * O checkout público lista entrega OU retirada; aqui o filtro é do canal do pedido.
 */
export function meioVisivelParaTipoPedidoManual(
  meio: MeioPagamento,
  tipoAtendimento?: TipoAtendimentoDelivery | null
): boolean {
  if (tipoAtendimento === 'entrega' || tipoAtendimento === 'retirada') {
    return meio.disponivelParaTipoEntrega(tipoAtendimento)
  }
  return meioVisivelNoPedidoBalcao(meio)
}

/**
 * Query do GET de meios para o pedido manual: um canal por vez, sem legado
 * `ativoDelivery` (no backend isso vira entrega e AND com retirada esconde o meio).
 */
export function filtroListagemMeiosPedidoManual(
  tipoAtendimento?: TipoAtendimentoDelivery | null
): FiltroListagemMeiosPedidoManual {
  if (tipoAtendimento === 'entrega') {
    return { ativoEntregaDelivery: true }
  }
  if (tipoAtendimento === 'retirada') {
    return { ativoRetiradaDelivery: true }
  }
  return { ativo: true }
}

/** Invariante de canal depois da listagem (defesa se a API vier mais larga). */
export function filtrarMeiosPedidoManual(
  meios: readonly MeioPagamento[],
  tipoAtendimento?: TipoAtendimentoDelivery | null
): MeioPagamento[] {
  return meios.filter(meio => meioVisivelParaTipoPedidoManual(meio, tipoAtendimento))
}
