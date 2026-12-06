import type { LoginEmpresaSnapshot } from '@/src/domain/types/LoginEmpresaSnapshot'
import { isLikelyHubSessionTokenError } from '@/src/presentation/components/features/minhas-empresas/utils/hubSessionTokenFeedback'
import { PAGE_SIZE_EMPRESAS_FLOW } from './filtrarEmpresasFlow'

const FETCH_EMPRESAS_MS = 10_000

async function fetchEmpresasComTempo(input: RequestInfo, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), FETCH_EMPRESAS_MS)
  try {
    return await fetch(input, { ...init, signal: ctrl.signal })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error('A lista de empresas demorou demais. Verifique a internet e tente de novo.')
    }
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error('A lista de empresas demorou demais. Verifique a internet e tente de novo.')
    }
    throw e
  } finally {
    clearTimeout(t)
  }
}

export type PaginaEmpresasAcesso = {
  items: LoginEmpresaSnapshot[]
  hasNext: boolean
  count: number
  /** Offset do próximo GET no backend (não usar `items.length` após filtrar delivery). */
  nextOffset: number
}

export function mapEmpresaAcessoItem(raw: unknown): LoginEmpresaSnapshot | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Record<string, unknown>
  const id = p.id != null ? String(p.id).trim() : ''
  const nomeFantasia =
    (typeof p.nomeFantasia === 'string' && p.nomeFantasia.trim()) ||
    (typeof p.nome === 'string' && p.nome.trim()) ||
    (typeof p.razaoSocial === 'string' && p.razaoSocial.trim()) ||
    ''
  const cnpj =
    (typeof p.cnpj === 'string' && p.cnpj.trim()) ||
    (typeof p.documento === 'string' && p.documento.trim()) ||
    ''
  if (!id || !nomeFantasia || !cnpj) return null
  if (p.ativo === false) return null
  const bloqueado = typeof p.bloqueado === 'boolean' ? p.bloqueado : false
  return { id, nomeFantasia, cnpj, bloqueado }
}

export function parsePaginaEmpresasAcesso(payload: unknown): PaginaEmpresasAcesso {
  const rec = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {}
  const rawItems = Array.isArray(rec.items)
    ? rec.items
    : Array.isArray(rec.empresas)
      ? rec.empresas
      : []
  const items = rawItems
    .map(mapEmpresaAcessoItem)
    .filter((e): e is LoginEmpresaSnapshot => e !== null)
  const count = typeof rec.count === 'number' ? rec.count : items.length
  const offset = typeof rec.offset === 'number' ? rec.offset : 0
  const hasNext =
    typeof rec.hasNext === 'boolean'
      ? rec.hasNext
      : items.length > 0 && items.length + offset < count
  const nextOffset =
    typeof rec.nextOffset === 'number' && Number.isFinite(rec.nextOffset)
      ? rec.nextOffset
      : offset + items.length
  return { items, hasNext, count, nextOffset }
}

export function deveIrAoLoginPorSessao(status: number, message: string): boolean {
  if (status === 401) return true
  return isLikelyHubSessionTokenError(message)
}

export async function fetchEmpresasAcessoPagina(input: {
  offset: number
  q: string
  bearer: string
  limit?: number
}): Promise<PaginaEmpresasAcesso> {
  const limit = input.limit ?? PAGE_SIZE_EMPRESAS_FLOW
  const params = new URLSearchParams({
    offset: String(Math.max(0, input.offset)),
    limit: String(limit),
  })
  const q = input.q.trim()
  if (q) params.set('q', q)

  const res = await fetchEmpresasComTempo(`/api/auth/empresas-acesso?${params}`, {
    method: 'GET',
    credentials: 'include',
    headers: { Authorization: `Bearer ${input.bearer}` },
  })
  const body = (await res.json().catch(() => null)) as
    | { message?: string; error?: string }
    | PaginaEmpresasAcesso
    | null
  const message =
    body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `Erro ${res.status}`

  if (!res.ok) {
    const err = new Error(message) as Error & { status?: number }
    err.status = res.status
    throw err
  }
  return parsePaginaEmpresasAcesso(body)
}

const inflightIdsDelivery = new Map<string, Promise<Set<string>>>()

/** Filtra ids do hub: só lojas com empresa delivery configurada. */
export async function fetchIdsEmpresasComDelivery(input: {
  bearer: string
  ids: readonly string[]
}): Promise<Set<string>> {
  const ids = [...new Set(input.ids.map(id => id.trim()).filter(Boolean))].sort()
  if (ids.length === 0) return new Set()
  const chave = ids.join(',')
  const emCurso = inflightIdsDelivery.get(chave)
  if (emCurso) return emCurso

  const pedido = (async () => {
    const res = await fetchEmpresasComTempo('/api/auth/empresas-acesso/com-delivery', {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${input.bearer}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ids }),
    })
    const body = (await res.json().catch(() => null)) as
      | { ids?: unknown; message?: string; error?: string }
      | null
    if (!res.ok) {
      const message =
        body && typeof body.message === 'string'
          ? body.message
          : body && typeof body.error === 'string'
            ? body.error
            : `Erro ${res.status}`
      const err = new Error(message) as Error & { status?: number }
      err.status = res.status
      throw err
    }
    const ok = Array.isArray(body?.ids)
      ? body.ids.filter((id): id is string => typeof id === 'string' && id.length > 0)
      : []
    return new Set(ok)
  })().finally(() => {
    inflightIdsDelivery.delete(chave)
  })
  inflightIdsDelivery.set(chave, pedido)
  return pedido
}

export function filtrarEmpresasPorIdsComDelivery(
  empresas: readonly LoginEmpresaSnapshot[],
  idsComDelivery: ReadonlySet<string>
): LoginEmpresaSnapshot[] {
  return empresas.filter(e => idsComDelivery.has(e.id))
}
