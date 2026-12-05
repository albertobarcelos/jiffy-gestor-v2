'use client'

import { useCallback, useRef, useState } from 'react'
import { useImpressaoDelivery } from '@/src/presentation/components/features/delivery/hooks/useImpressaoDelivery'
import { useNovoPedidoDetalheContext } from '../context/NovoPedidoDetalheContext'
import { useNovoPedidoFormContext } from '../context/NovoPedidoFormContext'
import {
  podeReimprimirCupomNoDetalhe,
  resolverColunaDetalhePedido,
} from '../utils/detalheVisaoUnica'

export function usePedidoDetalhesReimpressao() {
  const {
    modoVisualizacao,
    vendaId,
    isLoadingVenda,
    detalhesPedidoMeta,
    detalhesEntregaPedido,
  } = useNovoPedidoDetalheContext()
  const { pedidoDeliveryGestor } = useNovoPedidoFormContext()
  const { reimprimirCupomPorVendaId } = useImpressaoDelivery()
  const [reimprimindo, setReimprimindo] = useState(false)
  const reimprimindoLockRef = useRef(false)

  const colunaDetalhe = resolverColunaDetalhePedido({
    statusEtapaOperacional: detalhesPedidoMeta?.statusEtapaOperacional,
    detalhesEntrega: detalhesEntregaPedido,
  })
  const vendaIdReimpressao = vendaId?.trim() ?? ''
  const mostrar =
    Boolean(vendaIdReimpressao) &&
    !isLoadingVenda &&
    podeReimprimirCupomNoDetalhe({
      modoVisualizacao,
      pedidoDelivery: pedidoDeliveryGestor,
      coluna: colunaDetalhe,
    })

  const reimprimir = useCallback(async () => {
    if (reimprimindoLockRef.current || !vendaIdReimpressao) return
    reimprimindoLockRef.current = true
    setReimprimindo(true)
    try {
      await reimprimirCupomPorVendaId(vendaIdReimpressao, colunaDetalhe)
    } finally {
      reimprimindoLockRef.current = false
      setReimprimindo(false)
    }
  }, [colunaDetalhe, reimprimirCupomPorVendaId, vendaIdReimpressao])

  return { mostrar, reimprimindo, reimprimir }
}
