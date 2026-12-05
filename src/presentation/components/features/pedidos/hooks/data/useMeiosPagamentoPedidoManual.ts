'use client'

import { useEffect, useMemo } from 'react'
import {
  filtrarMeiosPedidoManual,
  filtroListagemMeiosPedidoManual,
} from '@/src/application/meios-pagamentos/resolverFiltroMeiosPagamentoNovoPedido'
import type { TipoAtendimentoDelivery } from '@/src/domain/types/vendaDetalhe'
import { useMeiosPagamentoInfinite } from '@/src/presentation/hooks/useMeiosPagamento'
import { ordenarMeiosPagamentoPadrao } from '@/src/shared/utils/corFormaPagamentoFiscal'

const PAGINA_MEIOS_PEDIDO = 100

function esgotarPaginas(query: {
  enabled: boolean
  hasNextPage: boolean
  isFetchingNextPage: boolean
  fetchNextPage: () => Promise<unknown>
}) {
  if (!query.enabled || !query.hasNextPage || query.isFetchingNextPage) return
  void query.fetchNextPage()
}

/**
 * Meios do pedido manual: uma listagem, um canal.
 * Balcão → Terminal (`ativo=true`). Delivery → só entrega ou só retirada.
 */
export function useMeiosPagamentoPedidoManual(
  enabled: boolean,
  tipoAtendimento?: TipoAtendimentoDelivery | null
) {
  const filtro = filtroListagemMeiosPedidoManual(tipoAtendimento)
  const listagem = useMeiosPagamentoInfinite({
    limit: PAGINA_MEIOS_PEDIDO,
    ...filtro,
    enabled,
    refetchOnWindowFocus: false,
  })

  useEffect(() => {
    esgotarPaginas({
      enabled,
      hasNextPage: Boolean(listagem.hasNextPage),
      isFetchingNextPage: listagem.isFetchingNextPage,
      fetchNextPage: listagem.fetchNextPage,
    })
  }, [enabled, listagem.hasNextPage, listagem.isFetchingNextPage, listagem.fetchNextPage])

  const meiosPagamento = useMemo(() => {
    const brutos = (listagem.data?.pages ?? []).flatMap(page => page.meiosPagamento ?? [])
    return ordenarMeiosPagamentoPadrao(filtrarMeiosPedidoManual(brutos, tipoAtendimento))
  }, [listagem.data, tipoAtendimento])

  return {
    meiosPagamento,
    isPending: enabled && listagem.isPending,
    isFetching: enabled && listagem.isFetching,
  }
}
