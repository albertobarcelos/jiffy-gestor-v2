import { useQuery } from '@tanstack/react-query'
import { buscarDisponibilidadeDeliveryPublicoUseCase } from '@/src/infrastructure/di/deliveryPublicoUseCases'
import type { BuscarDisponibilidadeDeliveryPublicoParams } from '@/src/application/ports/delivery-publico'

/** Disponibilidade muda pouco; cache curto evita martelar o backend ao trocar de data. */
const DISPONIBILIDADE_QUERY_STALE_MS = 1000 * 30

export function publicDeliveryDisponibilidadeQueryKey(
  slug: string,
  params: BuscarDisponibilidadeDeliveryPublicoParams
) {
  return ['public-delivery', slug, 'disponibilidade', params.tipoEntrega, params.data ?? null] as const
}

export function useDisponibilidadeDeliveryPublica(
  slug: string,
  params: BuscarDisponibilidadeDeliveryPublicoParams,
  enabled = true
) {
  return useQuery({
    queryKey: publicDeliveryDisponibilidadeQueryKey(slug, params),
    queryFn: () => buscarDisponibilidadeDeliveryPublicoUseCase.execute(slug, params),
    enabled: enabled && Boolean(slug),
    staleTime: DISPONIBILIDADE_QUERY_STALE_MS,
  })
}
