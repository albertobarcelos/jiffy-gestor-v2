import { serializarPedidosDeliveryQueryParams } from '@/src/application/dto/api/pedidoDeliveryListQuery'
import { comRetry429 } from '@/src/application/shared/retryHttp429'
import type { PedidosDeliveryListResponse } from '@/src/application/dto/api/pedidoDeliveryListApi'
import type { PedidoDeliverySummaryApi } from '@/src/application/dto/api/pedidoDeliveryListApi'
import type { ApiClient } from '@/src/infrastructure/api/apiClient'

const PAGE_SIZE = 100
const MAX_PAGES = 200
const CACHE_TTL_MS = 90_000

type CacheEntry = {
  expiresAt: number
  pedidos: PedidoDeliverySummaryApi[]
}

type GlobalCache = typeof globalThis & {
  __jiffyDashboardDeliveryListCache?: Map<string, CacheEntry>
  __jiffyDashboardDeliveryListInflight?: Map<string, Promise<PedidoDeliverySummaryApi[]>>
}

export function buildDashboardDeliveryPeriodoCacheKey(input: {
  empresaId: string
  inicioIso: string
  fimIso: string
}): string {
  return `${input.empresaId}|${input.inicioIso}|${input.fimIso}`
}

function getStore(): Map<string, CacheEntry> {
  const g = globalThis as GlobalCache
  if (!g.__jiffyDashboardDeliveryListCache) {
    g.__jiffyDashboardDeliveryListCache = new Map()
  }
  return g.__jiffyDashboardDeliveryListCache
}

function getInflight(): Map<string, Promise<PedidoDeliverySummaryApi[]>> {
  const g = globalThis as GlobalCache
  if (!g.__jiffyDashboardDeliveryListInflight) {
    g.__jiffyDashboardDeliveryListInflight = new Map()
  }
  return g.__jiffyDashboardDeliveryListInflight
}

async function carregarPedidosDeliveryPeriodo(input: {
  apiClient: ApiClient
  headers: HeadersInit
  inicioIso: string
  fimIso: string
}): Promise<PedidoDeliverySummaryApi[]> {
  const { apiClient, headers, inicioIso, fimIso } = input
  const items: PedidoDeliverySummaryApi[] = []
  let offset = 0
  let total: number | null = null

  for (let page = 0; page < MAX_PAGES; page++) {
    const qs = serializarPedidosDeliveryQueryParams({
      offset,
      limit: PAGE_SIZE,
      statusDelivery: ['FINALIZADO', 'CANCELADO'],
      dataFinalizacaoInicial: inicioIso,
      dataFinalizacaoFinal: fimIso,
    })

    const response = await comRetry429(() =>
      apiClient.request<PedidosDeliveryListResponse>(`/api/v1/delivery/pedidos?${qs.toString()}`, {
        method: 'GET',
        headers,
      })
    )

    const data = response.data
    const pageItems = Array.isArray(data?.items) ? data.items : []
    items.push(...pageItems)

    if (typeof data?.count === 'number') total = data.count
    offset += pageItems.length

    if (pageItems.length === 0) break
    if (pageItems.length < PAGE_SIZE) break
    if (total != null && offset >= total) break
  }

  return items
}

/**
 * Lista FINALIZADO + CANCELADO do módulo delivery no mesmo período do dashboard.
 * Compartilha dump ~90s entre resumo, evolução, top produtos e métodos de pagamento.
 */
export async function buscarPedidosDeliveryPeriodoDashboard(input: {
  apiClient: ApiClient
  headers: HeadersInit
  inicioIso: string
  fimIso: string
  empresaId?: string
}): Promise<PedidoDeliverySummaryApi[]> {
  const { apiClient, headers, inicioIso, fimIso, empresaId = '' } = input
  if (!inicioIso || !fimIso) return []

  const cacheKey = buildDashboardDeliveryPeriodoCacheKey({ empresaId, inicioIso, fimIso })
  const store = getStore()
  const hit = store.get(cacheKey)
  if (hit && hit.expiresAt > Date.now()) {
    return hit.pedidos
  }

  const inflight = getInflight()
  const pending = inflight.get(cacheKey)
  if (pending) return pending

  const promise = carregarPedidosDeliveryPeriodo({ apiClient, headers, inicioIso, fimIso })
    .then(pedidos => {
      store.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, pedidos })
      if (store.size > 30) {
        const now = Date.now()
        for (const [k, v] of store) {
          if (now > v.expiresAt) store.delete(k)
        }
      }
      return pedidos
    })
    .finally(() => {
      inflight.delete(cacheKey)
    })

  inflight.set(cacheKey, promise)
  return promise
}
