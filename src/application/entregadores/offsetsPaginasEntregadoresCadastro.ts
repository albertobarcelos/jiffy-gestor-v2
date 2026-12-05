import { ENTREGADOR_CADASTRO_LIMITE_PAGINA } from '@/src/application/dto/delivery/EntregadorCadastroDTO'

const MAX_PAGINAS_EXTRA = 50

/**
 * Offsets das páginas seguintes de `GET /delivery/entregadores`.
 * Confia em `count` + `hasNext` do contrato; se o count vier curto e ainda houver próxima,
 * pede ao menos mais uma página.
 */
export function offsetsPaginasEntregadoresCadastro(page: {
  hasNext: boolean
  count: number
  itemsLength: number
  limit: number
}): number[] {
  if (!page.hasNext) return []
  const step = page.limit > 0 ? page.limit : ENTREGADOR_CADASTRO_LIMITE_PAGINA
  const teto = Math.max(page.count, page.itemsLength + step)
  const maxOffset = step * MAX_PAGINAS_EXTRA
  const offsets: number[] = []
  for (let offset = step; offset < teto && offset <= maxOffset; offset += step) {
    offsets.push(offset)
  }
  return offsets
}
