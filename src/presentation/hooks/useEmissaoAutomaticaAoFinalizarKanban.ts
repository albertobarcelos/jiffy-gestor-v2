'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/src/presentation/stores/authStore'
import { useEstacaoDestePc } from '@/src/presentation/hooks/useEstacaoDestePc'
import { useEstacoesImpressao } from '@/src/presentation/hooks/useEstacaoImpressaoQueries'
import { isSuperficieExpedicaoApp } from '@/src/application/expedicao/app/detectarSuperficieExpedicao'
import { tentarEmissaoAutomaticaAoFinalizar } from '@/src/presentation/realtime/tentarEmissaoAutomaticaAoFinalizar'
import { coletarVendasEntreguesDoCacheKanban } from '@/src/presentation/realtime/coletarVendasEntreguesDoCacheKanban'
import { isKanbanPedidosDeliveryInfiniteQueryKey } from '@/features/kanban/hooks/kanbanListagemQueryCache'
import type { VendaUnificadaDTO } from '@/src/application/dto/VendaUnificadaDTO'

const INTERVALO_ENTRE_EMISSOES_MS = 800

function idsDasVendas(vendas: readonly VendaUnificadaDTO[]): string {
  return vendas.map(venda => venda.id).join(',')
}

/**
 * A Principal observa Entregues no cache do quadro: chegou lá (por ela ou
 * por outra estação), lê a NF auto e emite em segundo plano.
 */
export function useObservarEntreguesEmissaoAutomatica() {
  const queryClient = useQueryClient()
  const [vendas, setVendas] = useState<VendaUnificadaDTO[]>(() =>
    coletarVendasEntreguesDoCacheKanban(queryClient)
  )

  useEffect(() => {
    const sincronizar = () => {
      const next = coletarVendasEntreguesDoCacheKanban(queryClient)
      setVendas(prev => (idsDasVendas(prev) === idsDasVendas(next) ? prev : next))
    }
    sincronizar()
    return queryClient.getQueryCache().subscribe(event => {
      if (event.query && isKanbanPedidosDeliveryInfiniteQueryKey(event.query.queryKey)) {
        sincronizar()
      }
    })
  }, [queryClient])

  useEmissaoAutomaticaAoFinalizarKanban(vendas)
}

/**
 * Emite os pedidos de Entregues ainda sem nota, no PC da Principal.
 */
export function useEmissaoAutomaticaAoFinalizarKanban(vendas: readonly VendaUnificadaDTO[]) {
  const queryClient = useQueryClient()
  const { estacaoId } = useEstacaoDestePc()
  const estacoesQuery = useEstacoesImpressao(Boolean(estacaoId) || vendas.length > 0)
  const ids = useMemo(() => idsDasVendas(vendas), [vendas])
  const vendasRef = useRef(vendas)
  vendasRef.current = vendas

  useEffect(() => {
    if (!ids) return
    const token = useAuthStore.getState().tenantAuth?.getAccessToken() ?? null
    const superficieApp = isSuperficieExpedicaoApp({
      pathname: window.location.pathname,
      search: window.location.search,
      host: window.location.host,
    })
    const estacoes = estacoesQuery.data ?? []
    let cancelado = false

    void (async () => {
      for (const venda of vendasRef.current) {
        if (cancelado) return
        const resultado = await tentarEmissaoAutomaticaAoFinalizar({
          estacaoVinculadaId: estacaoId,
          estacoes,
          statusDelivery: 'FINALIZADO',
          superficieApp,
          vendaId: venda.id,
          venda,
          token,
          queryClient,
        })
        if (cancelado) return
        if (resultado === 'ok') {
          await new Promise(resolve => setTimeout(resolve, INTERVALO_ENTRE_EMISSOES_MS))
        }
      }
    })()

    return () => {
      cancelado = true
    }
  }, [estacaoId, estacoesQuery.data, ids, queryClient])
}
