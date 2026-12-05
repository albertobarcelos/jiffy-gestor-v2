import type { PecaTambemProdutoDTO } from '@/src/application/dto/delivery-publico/DeliveryPublicoDTO'

/** Backend ainda não publicou GET /delivery/catalogo/:slug/peca-tambem. */
export function backendAindaNaoTemPecaTambem(status: number): boolean {
  return status === 404 || status === 405 || status === 501
}

export type SugestoesPecaTambemResolvidas =
  | { ok: true; produtos: PecaTambemProdutoDTO[] }
  | { ok: false; status: number }

/**
 * Carrossel é opcional. Contrato ausente vira lista vazia — o checkout segue.
 * Falha de servidor (5xx) continua erro para o caller decidir.
 */
export function resolverSugestoesPecaTambem(input: {
  ok: boolean
  status: number
  body: unknown
}): SugestoesPecaTambemResolvidas {
  if (!input.ok) {
    if (backendAindaNaoTemPecaTambem(input.status)) {
      return { ok: true, produtos: [] }
    }
    return { ok: false, status: input.status }
  }

  const raw =
    input.body && typeof input.body === 'object'
      ? (input.body as { produtos?: unknown })
      : null
  const produtos = Array.isArray(raw?.produtos) ? (raw.produtos as PecaTambemProdutoDTO[]) : []
  return { ok: true, produtos }
}
