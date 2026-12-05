import { describe, expect, it } from 'vitest'
import {
  PEDIDO_CATALOGO_GRADE_COMPACTO_CLASS,
  resolverLayoutCatalogoProdutoPedido,
} from '@/src/presentation/components/features/pedidos/components/catalogo/pedidoCatalogoLayout'

describe('resolverLayoutCatalogoProdutoPedido', () => {
  it('usa foto quando ha url', () => {
    expect(resolverLayoutCatalogoProdutoPedido('https://cdn.jiffy/a.jpg')).toBe('foto')
  })

  it('usa quadradinho quando nao ha foto', () => {
    expect(resolverLayoutCatalogoProdutoPedido(null)).toBe('quadradinho')
    expect(resolverLayoutCatalogoProdutoPedido('')).toBe('quadradinho')
    expect(resolverLayoutCatalogoProdutoPedido('   ')).toBe('quadradinho')
  })

  it('no compacto a grade tem 3 colunas', () => {
    expect(PEDIDO_CATALOGO_GRADE_COMPACTO_CLASS).toContain('grid-cols-3')
  })

  it('cai no quadradinho se a imagem falhar', () => {
    expect(resolverLayoutCatalogoProdutoPedido('https://cdn.jiffy/a.jpg', true)).toBe(
      'quadradinho'
    )
  })
})
