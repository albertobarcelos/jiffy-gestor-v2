'use client'

import { useIsMobile } from '@/src/presentation/hooks/useIsMobile'
import { LARGURA_NOVO_PEDIDO_COMPACTO_PX } from '../layout/novoPedidoShellLayout'

/** Celular, M11 e janela estreita: catálogo em faixa, sem as 3 colunas do desktop. */
export function useNovoPedidoCompacto(): boolean {
  return useIsMobile(LARGURA_NOVO_PEDIDO_COMPACTO_PX)
}
