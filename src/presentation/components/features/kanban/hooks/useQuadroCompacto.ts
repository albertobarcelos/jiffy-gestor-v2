'use client'

import { useCascoFredyAndroid } from '@/src/presentation/gestor-pedidos/kiosk/useCascoFredyAndroid'
import { useSuperficieQuadroPedidos } from '@/src/presentation/gestor-pedidos/kiosk/useSuperficieQuadroPedidos'
import { useIsMobile } from '@/src/presentation/hooks/useIsMobile'
import {
  LARGURA_LAYOUT_CELULAR_PX,
  LARGURA_LAYOUT_FREDY_KIOSK_PX,
  quadroDeveSerCompacto,
} from '../utils/kanbanQuadroLayout'

/**
 * Critério único do chrome kiosk: inbox, loja no topo, sem WhatsApp, barra embaixo.
 * Transporte TCP 9100 não entra aqui — só `useCascoFredyAndroid`.
 */
export function useQuadroCompacto(): boolean {
  const superficie = useSuperficieQuadroPedidos()
  const viewportCelular = useIsMobile(LARGURA_LAYOUT_CELULAR_PX)
  const viewportFredyKiosk = useIsMobile(LARGURA_LAYOUT_FREDY_KIOSK_PX)
  const cascoFredyAndroid = useCascoFredyAndroid()

  return quadroDeveSerCompacto({
    superficie,
    viewportCelular,
    viewportFredyKiosk,
    cascoFredyAndroid,
  })
}
