'use client'

import { useSecureTenantQuery } from '@/src/presentation/hooks/useSecureTenantQuery'
import { requireGestorConfig } from '@/src/infrastructure/api/gestorConfigRequest'
import { getDisponibilidadeDeliveryGestor } from '@/src/infrastructure/api/deliveryConfigApi'
import type { DisponibilidadeDeliveryGestorDTO } from '@/src/application/dto/delivery/DisponibilidadeDeliveryGestorDTO'

export type UseDisponibilidadeDeliveryGestorParams = {
  slug: string
  tipoEntrega: 'entrega' | 'retirada'
  /** YYYY-MM-DD — omitir = backend usa "hoje" no fuso da empresa. */
  data?: string
}

/** Disponibilidade de agendamento (slots) para o novo pedido delivery do Gestor. */
export function useDisponibilidadeDeliveryGestor(
  params: UseDisponibilidadeDeliveryGestorParams,
  enabled: boolean
) {
  return useSecureTenantQuery<DisponibilidadeDeliveryGestorDTO>(
    ['delivery', 'disponibilidade', params.slug, params.tipoEntrega, params.data ?? null],
    async ({ token }) =>
      requireGestorConfig(
        await getDisponibilidadeDeliveryGestor(token, params)
      ) as DisponibilidadeDeliveryGestorDTO,
    {
      enabled: enabled && Boolean(params.slug),
      staleTime: 1000 * 15,
      refetchOnWindowFocus: false,
    }
  )
}
