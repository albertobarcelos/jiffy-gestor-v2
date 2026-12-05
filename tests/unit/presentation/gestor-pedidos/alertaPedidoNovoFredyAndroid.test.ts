import { describe, expect, it } from 'vitest'
import { montarResumoNotificacaoPedidoNovo } from '@/src/presentation/gestor-pedidos/som/alertaPedidoNovoFredyAndroid'

describe('montarResumoNotificacaoPedidoNovo', () => {
  it('usa número, nome curto, tipo, valor e canal como na lista', () => {
    expect(
      montarResumoNotificacaoPedidoNovo({
        numeroVenda: 42,
        clienteNome: 'Maria Silva',
        tipoAtendimento: 'entrega',
        valorFinal: 35.9,
        origem: 'IFOOD',
      })
    ).toEqual({
      titulo: '42 · Maria S.',
      texto: 'Entrega · R$ 35,90 · iFood',
    })
  })

  it('cai no fallback sem número nem nome', () => {
    expect(montarResumoNotificacaoPedidoNovo({})).toEqual({
      titulo: 'Novo pedido',
      texto: 'Há um pedido novo no Fredy',
    })
  })
})
