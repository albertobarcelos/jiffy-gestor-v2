import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import { statusOperacionalEhEntregues } from '@/src/application/delivery/decidirEmissaoAutomaticaAoFinalizar'
import type { PedidosDeliveryInfinitePage } from '@/features/kanban/hooks/usePedidosDeliveryInfinite'
import { kanbanPedidosDeliveryInfiniteQueryFilter } from '@/features/kanban/hooks/kanbanListagemQueryCache'
import type { VendaUnificadaDTO } from '@/src/application/dto/VendaUnificadaDTO'

/** Pedidos já em Entregues no cache do quadro — a Principal mapeia isso. */
export function coletarVendasEntreguesDoCacheKanban(
  queryClient: QueryClient
): VendaUnificadaDTO[] {
  const queries = queryClient.getQueriesData<InfiniteData<PedidosDeliveryInfinitePage>>(
    kanbanPedidosDeliveryInfiniteQueryFilter()
  )
  const porId = new Map<string, VendaUnificadaDTO>()
  for (const [, data] of queries) {
    for (const page of data?.pages ?? []) {
      for (const item of page.items ?? []) {
        if (!item?.id) continue
        const emEntregues =
          statusOperacionalEhEntregues(item.statusEtapaOperacional) ||
          item.getEtapaKanban() === 'FINALIZADAS'
        if (!emEntregues) continue
        porId.set(item.id, item)
      }
    }
  }
  return [...porId.values()]
}
