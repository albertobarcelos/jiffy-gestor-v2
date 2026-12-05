import { HTTP_CONCORRENCIA_PADRAO, mapearComLimite } from '@/src/application/shared/executarComLimite'
import { comRetry429 } from '@/src/application/shared/retryHttp429'
import type { ApiClient } from '@/src/infrastructure/api/apiClient'
import type {
  AgregacaoPorProdutoId,
  VendaDetalheProdutos,
} from '@/src/infrastructure/dashboard/agregarVendasPorProdutoPdv'
import { pedidoDeliveryEhFinalizado } from '@/src/infrastructure/dashboard/agregarMetricasDeliveryDashboard'
import type { PedidoDeliverySummaryApi } from '@/src/application/dto/api/pedidoDeliveryListApi'
import {
  buildDashboardDeliveryPeriodoCacheKey,
  buscarPedidosDeliveryPeriodoDashboard,
} from '@/src/infrastructure/dashboard/buscarPedidosDeliveryPeriodoDashboard'

const CACHE_TTL_MS = 90_000

type DetalheDeliveryDashboard = VendaDetalheProdutos & { valorFinal?: number }

type CacheEntry = {
  expiresAt: number
  detalhes: DetalheDeliveryDashboard[]
}

type GlobalCache = typeof globalThis & {
  __jiffyDashboardDeliveryDetalhesCache?: Map<string, CacheEntry>
  __jiffyDashboardDeliveryDetalhesInflight?: Map<string, Promise<DetalheDeliveryDashboard[]>>
}

export function mesclarAgregacaoPorProdutoId(
  destino: AgregacaoPorProdutoId,
  extra: AgregacaoPorProdutoId
): AgregacaoPorProdutoId {
  for (const [id, agg] of extra) {
    const existente = destino.get(id)
    if (existente) {
      existente.quantidade += agg.quantidade
      existente.valorTotal += agg.valorTotal
      if (existente.nome === 'Produto Desconhecido' && agg.nome !== 'Produto Desconhecido') {
        existente.nome = agg.nome
      }
    } else {
      destino.set(id, { ...agg })
    }
  }
  return destino
}

function unwrapRegistro(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {}
  const obj = raw as Record<string, unknown>
  if (obj.data != null && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    return obj.data as Record<string, unknown>
  }
  return obj
}

function numeroSeguro(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Converte o GET delivery no shape que o Top Produtos já agrega (PDV). */
export function detalhePedidoDeliveryParaProdutosDashboard(raw: unknown): VendaDetalheProdutos & {
  valorFinal?: number
} {
  const registro = unwrapRegistro(raw)
  const lista = Array.isArray(registro.produtosLancados)
    ? registro.produtosLancados
    : Array.isArray(registro.produtos)
      ? registro.produtos
      : []

  const produtosLancados = lista
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map(item => {
      const quantidade = numeroSeguro(item.quantidade)
      const valorFinalLinha =
        item.valorFinal != null ? numeroSeguro(item.valorFinal) : quantidade * numeroSeguro(item.valorUnitario)
      const nomeProduto =
        typeof item.nomeProduto === 'string'
          ? item.nomeProduto
          : typeof item.nome === 'string'
            ? item.nome
            : undefined
      return {
        produtoId: String(item.produtoId ?? '').trim(),
        quantidade,
        valorFinal: valorFinalLinha,
        removido: item.removido === true,
        ...(nomeProduto ? { nomeProduto } : {}),
      }
    })
    .filter(item => item.produtoId)

  return {
    valorFinal: numeroSeguro(registro.valorFinal),
    produtosLancados,
  }
}

export function idsPedidosDeliveryFinalizados(pedidos: PedidoDeliverySummaryApi[]): string[] {
  return pedidos
    .filter(pedido => pedidoDeliveryEhFinalizado(pedido))
    .map(pedido => String(pedido.id ?? '').trim())
    .filter(Boolean)
}

/** Busca o detalhe só dos FINALIZADO para somar produtos no dashboard. */
export async function buscarDetalhesPedidosDeliveryDashboard(input: {
  apiClient: ApiClient
  headers: HeadersInit
  pedidoIds: string[]
  concurrency?: number
}): Promise<Array<VendaDetalheProdutos & { valorFinal?: number }>> {
  const { apiClient, headers, pedidoIds, concurrency = HTTP_CONCORRENCIA_PADRAO } = input
  if (pedidoIds.length === 0) return []

  const detalhes = await mapearComLimite(pedidoIds, async id => {
    try {
      const response = await comRetry429(() =>
        apiClient.request<unknown>(`/api/v1/delivery/pedidos/${encodeURIComponent(id)}`, {
          method: 'GET',
          headers,
        })
      )
      return detalhePedidoDeliveryParaProdutosDashboard(response.data)
    } catch {
      return null
    }
  }, concurrency)

  return detalhes.filter((item): item is DetalheDeliveryDashboard => item != null)
}

/**
 * Lista o período (cache compartilhado) e busca o detalhe só dos FINALIZADO, teto 4.
 * Top produtos e o relatório reutilizam o mesmo dump ~90s.
 */
export async function obterDetalhesPedidosDeliveryPeriodo(input: {
  apiClient: ApiClient
  headers: HeadersInit
  empresaId: string
  inicioIso: string
  fimIso: string
}): Promise<DetalheDeliveryDashboard[]> {
  const cacheKey = buildDashboardDeliveryPeriodoCacheKey({
    empresaId: input.empresaId,
    inicioIso: input.inicioIso,
    fimIso: input.fimIso,
  })

  const g = globalThis as GlobalCache
  if (!g.__jiffyDashboardDeliveryDetalhesCache) {
    g.__jiffyDashboardDeliveryDetalhesCache = new Map()
  }
  const store = g.__jiffyDashboardDeliveryDetalhesCache
  const hit = store.get(cacheKey)
  if (hit && hit.expiresAt > Date.now()) {
    return hit.detalhes
  }

  if (!g.__jiffyDashboardDeliveryDetalhesInflight) {
    g.__jiffyDashboardDeliveryDetalhesInflight = new Map()
  }
  const inflight = g.__jiffyDashboardDeliveryDetalhesInflight
  const pending = inflight.get(cacheKey)
  if (pending) return pending

  const promise = (async () => {
    const pedidos = await buscarPedidosDeliveryPeriodoDashboard({
      apiClient: input.apiClient,
      headers: input.headers,
      inicioIso: input.inicioIso,
      fimIso: input.fimIso,
      empresaId: input.empresaId,
    })
    const detalhes = await buscarDetalhesPedidosDeliveryDashboard({
      apiClient: input.apiClient,
      headers: input.headers,
      pedidoIds: idsPedidosDeliveryFinalizados(pedidos),
    })
    store.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, detalhes })
    if (store.size > 30) {
      const now = Date.now()
      for (const [k, v] of store) {
        if (now > v.expiresAt) store.delete(k)
      }
    }
    return detalhes
  })().finally(() => {
    inflight.delete(cacheKey)
  })

  inflight.set(cacheKey, promise)
  return promise
}
