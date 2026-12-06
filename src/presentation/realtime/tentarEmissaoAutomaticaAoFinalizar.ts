import {
  decidirEmissaoAutomaticaAoFinalizar,
  vendaElegivelParaEmissaoAutomaticaAoFinalizar,
} from '@/src/application/delivery/decidirEmissaoAutomaticaAoFinalizar'
import { resolveModeloParaEmitirNota } from '@/src/application/dto/VendaUnificadaDTO'
import type { VendaUnificadaDTO } from '@/src/application/dto/VendaUnificadaDTO'
import { emitirNotaPedidoDeliveryUseCase } from '@/src/infrastructure/composition/pedidoUseCases'
import type { EstacaoImpressaoResumo } from '@/src/domain/estacao-impressao/EstacaoImpressao'
import { invalidateKanbanVendasListagens } from '@/features/kanban/hooks/kanbanListagemQueryCache'
import type { QueryClient } from '@tanstack/react-query'

const tentativas = new Set<string>()

export function jaTentouEmissaoAutomatica(vendaId: string): boolean {
  return tentativas.has(vendaId)
}

function reservarTentativa(vendaId: string): boolean {
  if (tentativas.has(vendaId)) return false
  tentativas.add(vendaId)
  return true
}

function liberarTentativa(vendaId: string): void {
  tentativas.delete(vendaId)
}

function modeloParaEmissaoAutomatica(venda: VendaUnificadaDTO | null): 55 | 65 {
  if (!venda) return 65
  return resolveModeloParaEmitirNota(venda) ?? 65
}

/**
 * POST de emitir-nota no front, sem toast.
 * Só o PC da estação Principal, se a NF auto dela estiver ligada, no FINALIZADO.
 */
export async function tentarEmissaoAutomaticaAoFinalizar(input: {
  estacaoVinculadaId: string | null | undefined
  estacoes: readonly EstacaoImpressaoResumo[]
  statusDelivery: string | null | undefined
  superficieApp: boolean
  vendaId: string
  venda: VendaUnificadaDTO | null
  token: string | null
  queryClient?: QueryClient
}): Promise<'ok' | 'ignorada' | 'erro'> {
  const vendaId = input.vendaId.trim()
  if (!vendaId || !input.token) return 'ignorada'

  const decisao = decidirEmissaoAutomaticaAoFinalizar({
    estacaoVinculadaId: input.estacaoVinculadaId,
    estacoes: input.estacoes,
    statusDelivery: input.statusDelivery,
    superficieApp: input.superficieApp,
  })
  if (!decisao.emitir) return 'ignorada'

  if (input.venda && !vendaElegivelParaEmissaoAutomaticaAoFinalizar({
    tabelaOrigem: input.venda.tabelaOrigem,
    tipoVenda: input.venda.tipoVenda,
    statusEtapaOperacional: input.venda.statusEtapaOperacional || input.statusDelivery,
    statusFiscal: input.venda.statusFiscal,
    cancelado: input.venda.isCancelada(),
  })) {
    return 'ignorada'
  }

  if (input.venda && modeloParaEmissaoAutomatica(input.venda) === 55 && !input.venda.cliente?.id?.trim()) {
    return 'ignorada'
  }

  if (!reservarTentativa(vendaId)) return 'ignorada'

  try {
    await emitirNotaPedidoDeliveryUseCase.execute(
      vendaId,
      input.token,
      modeloParaEmissaoAutomatica(input.venda)
    )
    if (input.queryClient) {
      invalidateKanbanVendasListagens(input.queryClient, { refetchType: 'active' })
    }
    return 'ok'
  } catch (error) {
    liberarTentativa(vendaId)
    console.warn('[emissao-automatica] falhou', { vendaId, error })
    return 'erro'
  }
}
