import { comRetry429 } from '@/src/application/shared/retryHttp429'
import type { ApiClient } from '@/src/infrastructure/api/apiClient'

const PAGE_SIZE = 100
const MAX_PAGES = 400
const CACHE_TTL_MS = 90_000

export type StatusListaVendasPdv = 'FINALIZADA' | 'CANCELADA'

export type VendaListaPeriodoItem = {
  id: string
  valorFinal?: number
  dataFinalizacao?: string
  dataCancelamento?: string | null
}

type CacheEntry = {
  expiresAt: number
  items: VendaListaPeriodoItem[]
}

type GlobalCache = typeof globalThis & {
  __jiffyDashboardVendasListaCache?: Map<string, CacheEntry>
  __jiffyDashboardVendasListaInflight?: Map<string, Promise<VendaListaPeriodoItem[]>>
}

export function buildDashboardVendasListaCacheKey(input: {
  empresaId: string
  status: StatusListaVendasPdv
  inicioIso: string
  fimIso: string
}): string {
  return `${input.empresaId}|${input.status}|${input.inicioIso}|${input.fimIso}`
}

function getStore(): Map<string, CacheEntry> {
  const g = globalThis as GlobalCache
  if (!g.__jiffyDashboardVendasListaCache) {
    g.__jiffyDashboardVendasListaCache = new Map()
  }
  return g.__jiffyDashboardVendasListaCache
}

function getInflight(): Map<string, Promise<VendaListaPeriodoItem[]>> {
  const g = globalThis as GlobalCache
  if (!g.__jiffyDashboardVendasListaInflight) {
    g.__jiffyDashboardVendasListaInflight = new Map()
  }
  return g.__jiffyDashboardVendasListaInflight
}

function recortarItemLista(raw: unknown): VendaListaPeriodoItem | null {
  if (!raw || typeof raw !== 'object') return null
  const rec = raw as Record<string, unknown>
  const id = typeof rec.id === 'string' ? rec.id.trim() : ''
  if (!id) return null
  return {
    id,
    valorFinal: typeof rec.valorFinal === 'number' && Number.isFinite(rec.valorFinal) ? rec.valorFinal : undefined,
    dataFinalizacao: typeof rec.dataFinalizacao === 'string' ? rec.dataFinalizacao : undefined,
    dataCancelamento:
      rec.dataCancelamento == null
        ? rec.dataCancelamento
        : typeof rec.dataCancelamento === 'string'
          ? rec.dataCancelamento
          : null,
  }
}

async function carregarListaVendasPdvPeriodo(args: {
  apiClient: ApiClient
  headers: Record<string, string>
  status: StatusListaVendasPdv
  inicioIso: string
  fimIso: string
}): Promise<VendaListaPeriodoItem[]> {
  const items: VendaListaPeriodoItem[] = []
  let page = 0
  let totalPages: number | null = null

  while (totalPages == null ? page < MAX_PAGES : page < totalPages) {
    const params = new URLSearchParams()
    if (args.inicioIso) params.append('dataFinalizacaoInicial', args.inicioIso)
    if (args.fimIso) params.append('dataFinalizacaoFinal', args.fimIso)
    params.append('status', args.status)
    params.append('limit', String(PAGE_SIZE))
    params.append('offset', String(page * PAGE_SIZE))

    const response = await comRetry429(() =>
      args.apiClient.request<{
        items?: unknown[]
        count?: number
        total?: number
        totalCount?: number
        totalPages?: number
        limit?: number
      }>(`/api/v1/operacao-pdv/vendas?${params.toString()}`, {
        method: 'GET',
        headers: args.headers,
      })
    )

    const data = response.data ?? {}
    const pageItems = Array.isArray(data.items) ? data.items : []
    if (pageItems.length === 0) break

    for (const raw of pageItems) {
      const item = recortarItemLista(raw)
      if (item) items.push(item)
    }

    if (page === 0) {
      if (typeof data.totalPages === 'number' && data.totalPages > 0) {
        totalPages = Math.min(data.totalPages, MAX_PAGES)
      } else {
        const totalCount =
          (typeof data.count === 'number' && Number.isFinite(data.count) ? data.count : null) ??
          (typeof data.total === 'number' && Number.isFinite(data.total) ? data.total : null) ??
          (typeof data.totalCount === 'number' && Number.isFinite(data.totalCount) ? data.totalCount : null)
        if (typeof totalCount === 'number' && totalCount > 0) {
          totalPages = Math.min(Math.ceil(totalCount / PAGE_SIZE), MAX_PAGES)
        }
      }
    }

    if (pageItems.length < PAGE_SIZE) break
    page += 1
  }

  return items
}

/**
 * Lista PDV do período (só id, valor e datas) com cache ~90s.
 * Dump de detalhes e gráfico de evolução compartilham as mesmas páginas.
 */
export async function obterListaVendasPdvPeriodo(args: {
  apiClient: ApiClient
  headers: Record<string, string>
  empresaId: string
  status: StatusListaVendasPdv
  inicioIso: string
  fimIso: string
}): Promise<VendaListaPeriodoItem[]> {
  const cacheKey = buildDashboardVendasListaCacheKey({
    empresaId: args.empresaId,
    status: args.status,
    inicioIso: args.inicioIso,
    fimIso: args.fimIso,
  })

  const store = getStore()
  const hit = store.get(cacheKey)
  if (hit && hit.expiresAt > Date.now()) {
    return hit.items
  }

  const inflight = getInflight()
  const pending = inflight.get(cacheKey)
  if (pending) return pending

  const promise = carregarListaVendasPdvPeriodo({
    apiClient: args.apiClient,
    headers: args.headers,
    status: args.status,
    inicioIso: args.inicioIso,
    fimIso: args.fimIso,
  })
    .then(items => {
      store.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, items })
      if (store.size > 40) {
        const now = Date.now()
        for (const [k, v] of store) {
          if (now > v.expiresAt) store.delete(k)
        }
      }
      return items
    })
    .finally(() => {
      inflight.delete(cacheKey)
    })

  inflight.set(cacheKey, promise)
  return promise
}
