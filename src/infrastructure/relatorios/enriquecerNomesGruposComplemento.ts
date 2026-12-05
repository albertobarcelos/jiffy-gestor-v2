import { HTTP_CONCORRENCIA_PADRAO, mapearComLimite } from '@/src/application/shared/executarComLimite'
import { comRetry429 } from '@/src/application/shared/retryHttp429'
import type { ApiClient } from '@/src/infrastructure/api/apiClient'
import type { LinhaComplementoVendidoInterna } from '@/src/infrastructure/relatorios/agregarComplementosVendidos'

type GlobalCache = typeof globalThis & {
  __jiffyGrupoComplementoNomeCache?: Map<string, string>
}

/**
 * Preenche `grupoNome` via GET de grupos-complementos (cache em processo).
 */
export async function enriquecerNomesGruposComplemento(args: {
  apiClient: ApiClient
  headers: Record<string, string>
  linhas: LinhaComplementoVendidoInterna[]
  concurrency?: number
}): Promise<LinhaComplementoVendidoInterna[]> {
  const { apiClient, headers, linhas, concurrency = HTTP_CONCORRENCIA_PADRAO } = args
  const g = globalThis as GlobalCache
  const cache =
    g.__jiffyGrupoComplementoNomeCache ??
    (g.__jiffyGrupoComplementoNomeCache = new Map<string, string>())

  const ids = [
    ...new Set(
      linhas
        .map(l => l.grupoComplementoId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
    ),
  ]

  await mapearComLimite(ids, async id => {
    if (cache.has(id)) return
    try {
      const resp = await comRetry429(() =>
        apiClient.request<{ nome?: string }>(`/api/v1/cardapio/grupos-complementos/${id}`, {
          method: 'GET',
          headers,
        })
      )
      const nome = resp.data?.nome?.trim()
      if (nome) cache.set(id, nome)
    } catch {
      // mantém sem nome
    }
  }, concurrency)

  return linhas.map(l => ({
    ...l,
    grupoNome:
      l.grupoComplementoId && cache.has(l.grupoComplementoId)
        ? cache.get(l.grupoComplementoId)!
        : l.grupoNome,
  }))
}
