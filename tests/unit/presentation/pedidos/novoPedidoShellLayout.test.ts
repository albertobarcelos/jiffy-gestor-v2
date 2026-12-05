import { describe, expect, it } from 'vitest'
import {
  LARGURA_NOVO_PEDIDO_COMPACTO_PX,
  novoPedidoDeveSerCompacto,
} from '@/src/presentation/components/features/pedidos/layout/novoPedidoShellLayout'

describe('novoPedidoDeveSerCompacto', () => {
  it('usa catálogo em faixa no celular e no M11 (800 CSS)', () => {
    expect(novoPedidoDeveSerCompacto(390)).toBe(true)
    expect(novoPedidoDeveSerCompacto(800)).toBe(true)
    expect(novoPedidoDeveSerCompacto(LARGURA_NOVO_PEDIDO_COMPACTO_PX - 1)).toBe(true)
  })

  it('mantém as 3 colunas no desktop largo', () => {
    expect(novoPedidoDeveSerCompacto(LARGURA_NOVO_PEDIDO_COMPACTO_PX)).toBe(false)
    expect(novoPedidoDeveSerCompacto(1440)).toBe(false)
  })
})
