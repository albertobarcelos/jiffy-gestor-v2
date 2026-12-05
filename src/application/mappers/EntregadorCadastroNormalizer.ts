import {
  ENTREGADOR_CADASTRO_LIMITE_PAGINA,
  type EntregadorCadastroResumo,
  type PaginaEntregadoresCadastro,
} from '@/src/application/dto/delivery/EntregadorCadastroDTO'

export function parseAtivoCampo(value: unknown): boolean | null {
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === 1 || value === '1') return true
  if (value === 'false' || value === 0 || value === '0') return false
  return null
}

function extrairItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') {
    const o = payload as Record<string, unknown>
    if (Array.isArray(o.items)) return o.items
    if (Array.isArray(o.data)) return o.data
  }
  return []
}

export function normalizarEntregadorCadastroResumo(
  raw: unknown,
  fallbackAtivo?: boolean
): EntregadorCadastroResumo | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Record<string, unknown>
  const id = String(row.id ?? '').trim()
  if (!id) return null
  const ativoApi = parseAtivoCampo(row.ativo)
  return {
    id,
    nome: row.nome != null ? String(row.nome) : null,
    telefone: row.telefone != null ? String(row.telefone) : null,
    ativo: ativoApi ?? fallbackAtivo ?? true,
  }
}

/** Summary de `GET /delivery/entregadores` não envia `ativo`; o filtro da query preenche. */
export function parsePaginaEntregadoresCadastro(
  payload: unknown,
  fallbackAtivo?: boolean
): PaginaEntregadoresCadastro {
  const items = extrairItems(payload)
    .map(raw => normalizarEntregadorCadastroResumo(raw, fallbackAtivo))
    .filter((item): item is EntregadorCadastroResumo => item !== null)

  if (!payload || typeof payload !== 'object') {
    return {
      items,
      count: items.length,
      limit: ENTREGADOR_CADASTRO_LIMITE_PAGINA,
      hasNext: false,
    }
  }

  const o = payload as Record<string, unknown>
  const count = typeof o.count === 'number' && Number.isFinite(o.count) ? o.count : items.length
  const limit =
    typeof o.limit === 'number' && o.limit > 0
      ? o.limit
      : Math.max(items.length, ENTREGADOR_CADASTRO_LIMITE_PAGINA)
  const hasNext =
    typeof o.hasNext === 'boolean' ? o.hasNext : items.length >= limit && count > items.length

  return { items, count, limit, hasNext }
}
