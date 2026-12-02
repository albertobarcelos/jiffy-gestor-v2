import { describe, expect, it } from 'vitest'
import { montarResumoNotificacaoPedidoNovo } from '@/src/presentation/gestor-pedidos/som/alertaPedidoNovoFredyAndroid'

describe('montarResumoNotificacaoPedidoNovo', () => {
  it('usa número e nome do cliente', () => {
    expect(
      montarResumoNotificacaoPedidoNovo({
        numeroVenda: 42,
        clienteNome: 'Maria Silva',
      })
    ).toEqual({
      titulo: 'Pedido nº 42',
      texto: 'Maria Silva',
    })
  })

  it('cai no fallback sem número nem nome', () => {
    expect(montarResumoNotificacaoPedidoNovo({})).toEqual({
      titulo: 'Novo pedido',
      texto: 'Há um pedido novo no Fredy',
    })
  })
})
