'use client'

import { useSecureTenantQuery } from '@/src/presentation/hooks/useSecureTenantQuery'
import { useSecureTenantMutation } from '@/src/presentation/hooks/useSecureTenantMutation'
import { useInvalidateTenantQueries } from '@/src/presentation/hooks/useInvalidateTenantQueries'
import { requireGestorConfig } from '@/src/infrastructure/api/gestorConfigRequest'
import {
  getAgendamentoDeliveryConfig,
  putAgendamentoDeliveryConfig,
} from '@/src/infrastructure/api/deliveryConfigApi'
import type {
  AgendamentoDeliveryConfigDTO,
  AtualizarAgendamentoDeliveryConfigRequest,
} from '@/src/application/dto/delivery/AgendamentoDeliveryConfigDTO'

export const AGENDAMENTO_DELIVERY_QUERY_KEY = ['delivery', 'agendamento'] as const

export function useAgendamentoDeliveryConfig(options?: { enabled?: boolean }) {
  return useSecureTenantQuery<AgendamentoDeliveryConfigDTO>(
    AGENDAMENTO_DELIVERY_QUERY_KEY,
    async ({ token }) =>
      requireGestorConfig(
        await getAgendamentoDeliveryConfig(token)
      ) as AgendamentoDeliveryConfigDTO,
    {
      enabled: options?.enabled ?? true,
      staleTime: 1000 * 15,
    }
  )
}

export function useSalvarAgendamentoDeliveryConfig() {
  const invalidate = useInvalidateTenantQueries()

  return useSecureTenantMutation<
    AgendamentoDeliveryConfigDTO,
    AtualizarAgendamentoDeliveryConfigRequest
  >(
    async ({ token }, variables) => {
      return requireGestorConfig(
        await putAgendamentoDeliveryConfig(token, variables)
      ) as AgendamentoDeliveryConfigDTO
    },
    {
      onSuccess: async () => {
        await invalidate(AGENDAMENTO_DELIVERY_QUERY_KEY)
      },
    }
  )
}
