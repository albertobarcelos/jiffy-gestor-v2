import {
  estacaoEhReceptoraDelivery,
  resolverEstacaoReceptoraDelivery,
} from '@/src/domain/caixa-estacao/estacaoReceptoraDelivery'
import { EmissaoAutomaticaEstacaoPolicy } from '@/src/domain/policies/estacao/EmissaoAutomaticaEstacaoPolicy'
import { EtapaOperacionalDelivery } from '@/src/domain/value-objects/EtapaOperacionalDelivery'
import { StatusFiscalVenda } from '@/src/domain/value-objects/StatusFiscalVenda'
import { ehPedidoModuloDelivery } from '@/src/domain/services/pedido/PedidoModuloDelivery'
import { avaliarEmissaoFiscalDelivery } from '@/src/domain/services/pedido/RegrasEmissaoFiscalDelivery'

export type EstacaoEmissaoAutomatica = {
  id: string
  gestorDelivery: boolean
  emissaoAutomaticaAoFinalizar?: boolean
  ativo?: boolean
}

export type DecisaoEmissaoAutomaticaAoFinalizar = {
  emitir: boolean
  receptoraId: string | null
}

function estacoesAtivas(
  estacoes: readonly EstacaoEmissaoAutomatica[]
): EstacaoEmissaoAutomatica[] {
  return estacoes.filter(estacao => estacao.ativo !== false && estacao.id.trim())
}

/** App do entregador não emite. O POST sai no Gestor do PC da Principal. */
export function deveEmitirNotaAutomaticaNesteCliente(superficieApp: boolean): boolean {
  return !superficieApp
}

/** Entregues: FINALIZADO e aliases (ENTREGUE, FINALIZADAS, …). */
export function statusOperacionalEhEntregues(status: string | null | undefined): boolean {
  return EtapaOperacionalDelivery.tryParse(status)?.valor === 'FINALIZADO'
}

/** Coluna Entregues ou status de finalizado — quem moveu o card não importa. */
export function resolverStatusParaEmissaoAutomatica(input: {
  statusDelivery?: string | null
  etapaKanban?: string | null
}): string | null {
  if (statusOperacionalEhEntregues(input.statusDelivery)) return 'FINALIZADO'
  if (String(input.etapaKanban ?? '').trim().toUpperCase() === 'FINALIZADAS') {
    return 'FINALIZADO'
  }
  return input.statusDelivery?.trim() ? String(input.statusDelivery) : null
}

/**
 * A Principal (recebe os pedidos) observa Entregues.
 * Flag NF auto dela decide; o POST sai só no PC vinculado a essa estação,
 * tenha sido ela ou outra estação que jogou o pedido pra Entregues.
 */
export function decidirEmissaoAutomaticaAoFinalizar(input: {
  estacaoVinculadaId: string | null | undefined
  estacoes: readonly EstacaoEmissaoAutomatica[]
  statusDelivery: string | null | undefined
  superficieApp: boolean
}): DecisaoEmissaoAutomaticaAoFinalizar {
  const ativas = estacoesAtivas(input.estacoes)
  const receptora = resolverEstacaoReceptoraDelivery(ativas)
  const receptoraId = receptora?.id ?? null
  if (!deveEmitirNotaAutomaticaNesteCliente(input.superficieApp)) {
    return { emitir: false, receptoraId }
  }
  if (!statusOperacionalEhEntregues(input.statusDelivery)) {
    return { emitir: false, receptoraId }
  }
  if (!estacaoEhReceptoraDelivery(input.estacaoVinculadaId, ativas)) {
    return { emitir: false, receptoraId }
  }
  const flagLigada = receptora?.emissaoAutomaticaAoFinalizar === true
  if (!EmissaoAutomaticaEstacaoPolicy.valorEfetivo(true, flagLigada)) {
    return { emitir: false, receptoraId }
  }
  return { emitir: true, receptoraId }
}

export type VendaElegivelEmissaoAutomatica = {
  tabelaOrigem: 'venda' | 'venda_gestor'
  tipoVenda?: string | null
  statusEtapaOperacional?: string | null
  statusFiscal?: string | null
  cancelado?: boolean
}

/** Primeira emissão. Não reemite rejeitada nem mexe em nota já autorizada/em voo. */
export function vendaElegivelParaEmissaoAutomaticaAoFinalizar(
  venda: VendaElegivelEmissaoAutomatica
): boolean {
  if (venda.cancelado) return false
  if (!ehPedidoModuloDelivery(venda.tabelaOrigem, venda.tipoVenda)) return false
  if (avaliarEmissaoFiscalDelivery(venda) !== 'liberado') return false
  const fiscal = StatusFiscalVenda.tryParse(venda.statusFiscal)
  if (!fiscal || fiscal.isUnknown()) return true
  if (fiscal.isEmitida() || fiscal.aguardandoSefaz()) return false
  if (fiscal.isRejeitada() || fiscal.isCancelada() || fiscal.isInutilizada()) return false
  return true
}
