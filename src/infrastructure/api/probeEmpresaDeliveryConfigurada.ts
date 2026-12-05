import { ApiClient, ApiError } from '@/src/infrastructure/api/apiClient'
import { extractTokenInfo } from '@/src/shared/utils/validateToken'

const TTL_MS = 30 * 60 * 1000
const CONCURRENCY = 3
const cache = new Map<string, { ok: boolean; exp: number }>()

export type ClienteProbeEmpresa = {
  request<T>(
    endpoint: string,
    options?: RequestInit
  ): Promise<{ data: T; status: number }>
}

function cacheGet(empresaId: string): boolean | null {
  const hit = cache.get(empresaId)
  if (!hit) return null
  if (hit.exp < Date.now()) {
    cache.delete(empresaId)
    return null
  }
  return hit.ok
}

function cacheSet(empresaId: string, ok: boolean): void {
  cache.set(empresaId, { ok, exp: Date.now() + TTL_MS })
}

/** Testes / restart do processo. */
export function limparCacheProbeEmpresaDelivery(): void {
  cache.clear()
}

function ehErroServidor(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true
  return error.status >= 500
}

/**
 * A lista `GET /empresas` não diz se a loja tem empresa delivery.
 * Confirma com `GET /delivery/empresas/me` após mint de access, sem gravar cookie.
 */
export async function probeEmpresaDeliveryConfigurada(
  apiClient: ClienteProbeEmpresa,
  identityToken: string,
  empresaId: string
): Promise<boolean> {
  const cached = cacheGet(empresaId)
  if (cached !== null) return cached

  let accessToken: string
  const tokenJaDaEmpresa = extractTokenInfo(identityToken).empresaId === empresaId
  if (tokenJaDaEmpresa) {
    accessToken = identityToken
  } else {
    try {
      const escolher = await apiClient.request<{ accessToken?: string }>(
        '/api/v1/auth/escolher-empresa',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${identityToken}` },
          body: JSON.stringify({ empresaId }),
        }
      )
      const token = escolher.data?.accessToken
      if (typeof token !== 'string' || !token.trim()) return false
      accessToken = token
    } catch (error) {
      if (ehErroServidor(error)) return true
      return false
    }
  }

  try {
    await apiClient.request('/api/v1/delivery/empresas/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    cacheSet(empresaId, true)
    return true
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      cacheSet(empresaId, false)
      return false
    }
    if (ehErroServidor(error)) return true
    return false
  }
}

export async function filtrarEmpresasComDeliveryConfigurado<T extends { id: string }>(
  apiClient: ClienteProbeEmpresa,
  identityToken: string,
  empresas: readonly T[]
): Promise<T[]> {
  const out: T[] = []
  for (let i = 0; i < empresas.length; i += CONCURRENCY) {
    const chunk = empresas.slice(i, i + CONCURRENCY)
    const flags = await Promise.all(
      chunk.map(async empresa => ({
        empresa,
        ok: await probeEmpresaDeliveryConfigurada(apiClient, identityToken, empresa.id),
      }))
    )
    for (const { empresa, ok } of flags) {
      if (ok) out.push(empresa)
    }
  }
  return out
}

export function criarClienteProbeEmpresa(): ClienteProbeEmpresa {
  return new ApiClient()
}
