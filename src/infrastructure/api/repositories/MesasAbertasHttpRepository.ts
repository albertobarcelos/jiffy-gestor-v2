import type { PaginaUsuariosPdvResumo } from '@/src/application/dto/MesasAbertasDTO'
import {
  mapMesaAbertaSummary,
  mapMesasAbertasMetricas,
  mapUsuarioPdvResumo,
  resolveHasNextFromMesasResponse,
} from '@/src/application/mappers/MesasAbertasMapper'
import type { IUsuariosPdvResumoGateway } from '@/src/application/ports/IUsuariosPdvResumoGateway'
import { fetchGestorApi } from '@/src/infrastructure/api/fetchGestorApi'
import type { IMesasAbertasReadRepository } from '@/src/domain/repositories/IMesasAbertasReadRepository'
import type {
  ListarMesasAbertasApiParams,
  MesasAbertasApiPage,
  UsuarioPdvResumo,
} from '@/src/domain/types/mesasAbertas'

type UnknownRecord = Record<string, unknown>

export class MesasAbertasHttpRepository
  implements IMesasAbertasReadRepository, IUsuariosPdvResumoGateway
{
  async listarMesasAbertas(
    params: ListarMesasAbertasApiParams,
    token: string
  ): Promise<MesasAbertasApiPage> {
    const query = new URLSearchParams({
      limit: String(params.limit),
      offset: String(params.offset),
      status: params.status,
      tipoVenda: params.tipoVenda,
    })

    const response = await fetchGestorApi(`/api/vendas?${query.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as {
        error?: string
        message?: string
      }
      throw new Error(errorData.error || errorData.message || 'Erro ao buscar vendas')
    }

    const data = (await response.json()) as UnknownRecord
    const rawItems = Array.isArray(data.items) ? data.items : []
    const items = rawItems
      .map(mapMesaAbertaSummary)
      .filter((item): item is NonNullable<typeof item> => item !== null)

    const page = Math.floor(params.offset / Math.max(params.limit, 1))

    return {
      items,
      metricas: mapMesasAbertasMetricas(data.metricas),
      hasNext: resolveHasNextFromMesasResponse(data, page, params.limit),
      page,
    }
  }

  async listarPagina(
    token: string,
    params: { limit: number; offset: number }
  ): Promise<PaginaUsuariosPdvResumo> {
    const query = new URLSearchParams({
      limit: String(params.limit),
      offset: String(params.offset),
    })

    const response = await fetchGestorApi(`/api/usuarios?${query.toString()}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return { items: [], hasNext: false }
    }

    const data = (await response.json()) as UnknownRecord
    const rawItems = Array.isArray(data.items) ? data.items : []
    const items = rawItems
      .map(mapUsuarioPdvResumo)
      .filter((item): item is UsuarioPdvResumo => item !== null)

    const hasNext =
      typeof data.hasNext === 'boolean' ? data.hasNext : items.length === params.limit

    return { items, hasNext }
  }
}

export const mesasAbertasHttpRepository = new MesasAbertasHttpRepository()
