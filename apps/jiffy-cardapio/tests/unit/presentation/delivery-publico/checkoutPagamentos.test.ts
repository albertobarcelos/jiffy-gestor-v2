import { describe, expect, it } from 'vitest'
import {
  calcularTrocoCheckout,
  calcularTrocoReceberCheckout,
  deveLimparPagamentosPorMudancaTotal,
  pagamentosCobremTotalCheckout,
  pagamentosExcedemTotalSemTroco,
  restantePagamentoCheckout,
  resolverAdicaoPagamentoCheckout,
  somaPagamentosCheckout,
} from '@/src/application/services/delivery-publico/checkoutPagamentos'
import { montarPedidoPublico } from '@/src/application/mappers/MontarPedidoPublicoMapper'
import type { CheckoutFormData } from '@/src/application/dto/delivery-publico/CheckoutPublicoFormDTO'
import type { DeliveryCarrinhoItem } from '@/src/presentation/components/features/delivery-publico/shared/stores/deliveryCarrinhoStore'
import { aplicarPatchFormCheckout } from '@/src/presentation/components/features/delivery-publico/shared/hooks/checkout/formHelpers'
import {
  filtrarMeiosPagamentoPorTipoEntrega,
  meioDisponivelParaTipoEntrega,
} from '@/src/domain/policies/FiltrarMeiosPagamentoPorTipoEntrega'

const itemCarrinho: DeliveryCarrinhoItem = {
  id: 'i1',
  produtoId: 'p1',
  produtoNome: 'Produto',
  produtoImagemUrl: null,
  quantidade: 1,
  valorUnitario: 30.5,
  valorTotal: 30.5,
  observacoes: [],
  complementos: [],
  adicionadoEm: '2026-01-01T00:00:00.000Z',
}

function formBase(overrides: Partial<CheckoutFormData> = {}): CheckoutFormData {
  return {
    tipoEntrega: 'retirada',
    telefone: '11999999999',
    telefonePaisIso2: 'BR',
    nome: 'Cliente',
    modoEndereco: 'novo',
    enderecoIdSelecionado: '',
    rua: '',
    numero: '',
    bairro: '',
    cidade: '',
    estado: '',
    cep: '',
    complemento: '',
    pontoReferencia: '',
    etiquetaEndereco: 'casa',
    apelidoEndereco: 'Casa',
    pagamentos: [],
    observacaoPedido: '',
    cpfNotaFiscal: '',
    modoTempo: 'imediato',
    slotInicio: null,
    slotFim: null,
    slotLabel: null,
    ...overrides,
  }
}

const isDinheiro = (id: string) => id === 'dinheiro' || id === 'meio-dinheiro'

describe('checkoutPagamentosUtils', () => {
  it('calcula restante após lançamentos parciais', () => {
    expect(
      restantePagamentoCheckout(30.5, [
        { meioPagamentoId: 'pix', valor: 10 },
        { meioPagamentoId: 'dinheiro', valor: 5 },
      ])
    ).toBe(15.5)
  })

  it('zera restante quando dinheiro excede o total (cédula)', () => {
    expect(
      restantePagamentoCheckout(35, [{ meioPagamentoId: 'dinheiro', valor: 50 }])
    ).toBe(0)
  })

  it('considera total coberto com tolerância de centavos', () => {
    expect(
      pagamentosCobremTotalCheckout(30.5, [{ meioPagamentoId: 'pix', valor: 30.5 }])
    ).toBe(true)
    expect(
      pagamentosCobremTotalCheckout(30.5, [{ meioPagamentoId: 'pix', valor: 20 }])
    ).toBe(false)
  })

  it('considera coberto com overpayment de dinheiro', () => {
    expect(
      pagamentosCobremTotalCheckout(
        85,
        [
          { meioPagamentoId: 'debito', valor: 50 },
          { meioPagamentoId: 'dinheiro', valor: 50 },
        ],
        isDinheiro
      )
    ).toBe(true)
  })

  it('não cobre com overpayment sem dinheiro', () => {
    expect(
      pagamentosCobremTotalCheckout(
        85,
        [
          { meioPagamentoId: 'debito', valor: 50 },
          { meioPagamentoId: 'pix', valor: 50 },
        ],
        isDinheiro
      )
    ).toBe(false)
  })

  it('detecta overpayment sem troco válido (crédito/pix)', () => {
    expect(
      pagamentosExcedemTotalSemTroco(
        40,
        [{ meioPagamentoId: 'credito', valor: 50 }],
        isDinheiro
      )
    ).toBe(true)
  })

  it('não marca overpayment inconsistente quando há troco de dinheiro', () => {
    expect(
      pagamentosExcedemTotalSemTroco(
        40,
        [{ meioPagamentoId: 'dinheiro', valor: 50 }],
        isDinheiro
      )
    ).toBe(false)
  })

  it('limpa pagamentos só quando o total oficial muda', () => {
    expect(deveLimparPagamentosPorMudancaTotal(50, 40, 1)).toBe(true)
    expect(deveLimparPagamentosPorMudancaTotal(50, 50, 1)).toBe(false)
    expect(deveLimparPagamentosPorMudancaTotal(50, 40, 0)).toBe(false)
    expect(deveLimparPagamentosPorMudancaTotal(null, 40, 1)).toBe(false)
  })

  it('soma pagamentos', () => {
    expect(
      somaPagamentosCheckout([
        { meioPagamentoId: 'a', valor: 10 },
        { meioPagamentoId: 'b', valor: 2.5 },
      ])
    ).toBe(12.5)
  })

  it('calcula troco a partir dos lançamentos', () => {
    expect(
      calcularTrocoCheckout(
        85,
        [
          { meioPagamentoId: 'debito', valor: 50 },
          { meioPagamentoId: 'dinheiro', valor: 50 },
        ],
        isDinheiro
      )
    ).toBe(15)
  })
})

describe('resolverAdicaoPagamentoCheckout', () => {
  it('lança valor parcial sem ultrapassar o restante', () => {
    expect(
      resolverAdicaoPagamentoCheckout({
        restante: 85,
        valorPagamento: 50,
        ehDinheiro: false,
        precisaTroco: false,
        valorCedula: null,
      })
    ).toEqual({
      ok: true,
      valorLancamento: 50,
      trocoReceber: 0,
    })
  })

  it('bloqueia valor maior que o restante', () => {
    const r = resolverAdicaoPagamentoCheckout({
      restante: 35,
      valorPagamento: 50,
      ehDinheiro: false,
      precisaTroco: false,
      valorCedula: null,
    })
    expect(r.ok).toBe(false)
  })

  it('dinheiro sem troco lança o valor do pagamento', () => {
    expect(
      resolverAdicaoPagamentoCheckout({
        restante: 35,
        valorPagamento: 35,
        ehDinheiro: true,
        precisaTroco: false,
        valorCedula: null,
      })
    ).toEqual({
      ok: true,
      valorLancamento: 35,
      trocoReceber: 0,
    })
  })

  it('dinheiro com troco: cobrança = cédula e troco a receber', () => {
    expect(
      resolverAdicaoPagamentoCheckout({
        restante: 35,
        valorPagamento: null,
        ehDinheiro: true,
        precisaTroco: true,
        valorCedula: 50,
      })
    ).toEqual({
      ok: true,
      valorLancamento: 50,
      trocoReceber: 15,
    })
  })

  it('dinheiro com troco exige cédula maior que o restante', () => {
    const r = resolverAdicaoPagamentoCheckout({
      restante: 35,
      valorPagamento: null,
      ehDinheiro: true,
      precisaTroco: true,
      valorCedula: 35,
    })
    expect(r.ok).toBe(false)
  })

  it('prévia de troco usa o restante a cobrir', () => {
    expect(calcularTrocoReceberCheckout(50, 35)).toBe(15)
    expect(calcularTrocoReceberCheckout(30, 35)).toBe(0)
  })
})

describe('montarPedidoPublico cobrancas', () => {
  const tokenCotacao = 'token-teste'

  it('envia N cobranças com os valores lançados', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [itemCarrinho],
      total: 30.5,
      form: formBase({
        pagamentos: [
          { meioPagamentoId: 'meio-pix', valor: 20 },
          { meioPagamentoId: 'meio-dinheiro', valor: 10.5 },
        ],
      }),
      tokenCotacao,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.cobrancas).toEqual([
      { meioPagamentoId: 'meio-pix', valor: 20, momentoCobranca: 'na_entrega' },
      { meioPagamentoId: 'meio-dinheiro', valor: 10.5, momentoCobranca: 'na_entrega' },
    ])
  })

  it('envia cédula no valor da cobrança em dinheiro e não injeta troco em observações', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [itemCarrinho],
      total: 30.5,
      form: formBase({
        pagamentos: [{ meioPagamentoId: 'meio-dinheiro', valor: 50 }],
        observacaoPedido: 'Sem cebola',
      }),
      tokenCotacao,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.cobrancas).toEqual([
      { meioPagamentoId: 'meio-dinheiro', valor: 50, momentoCobranca: 'na_entrega' },
    ])
    expect(result.payload.observacoes).toEqual(['Sem cebola'])
    expect(
      (result.payload.observacoes ?? []).some(o =>
        String(o).toLowerCase().includes('troco')
      )
    ).toBe(false)
  })

  it('envia CPF só em documentoCpfCnpj quando completo', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [itemCarrinho],
      total: 30.5,
      form: formBase({
        pagamentos: [{ meioPagamentoId: 'meio-pix', valor: 30.5 }],
        cpfNotaFiscal: '123.456.789-09',
      }),
      tokenCotacao,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.documentoCpfCnpj).toBe('12345678909')
    expect(result.payload.cliente).toEqual({ telefone: '11999999999' })
  })

  it('bloqueia CPF incompleto', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [itemCarrinho],
      total: 30.5,
      form: formBase({
        pagamentos: [{ meioPagamentoId: 'meio-pix', valor: 30.5 }],
        cpfNotaFiscal: '123.456',
      }),
      tokenCotacao,
    })

    expect(result.ok).toBe(false)
  })

  it('aceita telefoneApi quando o input Celular está vazio', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [itemCarrinho],
      total: 30.5,
      form: formBase({
        telefone: '',
        pagamentos: [{ meioPagamentoId: 'meio-pix', valor: 30.5 }],
      }),
      telefoneApi: '11999999999',
      tokenCotacao,
    })

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.cliente.telefone).toBe('11999999999')
  })
})

describe('aplicarPatchFormCheckout', () => {
  it('zera pagamentos ao mudar tipoEntrega e não reidrata em modoTempo seguinte', () => {
    const comPagamento = formBase({
      tipoEntrega: 'entrega',
      pagamentos: [{ meioPagamentoId: 'credito', valor: 55 }],
    })

    const aposTipo = aplicarPatchFormCheckout(comPagamento, 'tipoEntrega', 'retirada')
    expect(aposTipo.tipoEntrega).toBe('retirada')
    expect(aposTipo.pagamentos).toEqual([])

    const aposModo = aplicarPatchFormCheckout(aposTipo, 'modoTempo', 'imediato')
    expect(aposModo.pagamentos).toEqual([])
    expect(aposModo.modoTempo).toBe('imediato')
  })

  it('preserva pagamentos ao editar campos que não invalidam cotação', () => {
    const comPagamento = formBase({
      pagamentos: [{ meioPagamentoId: 'pix', valor: 30 }],
      observacaoPedido: '',
    })
    const next = aplicarPatchFormCheckout(comPagamento, 'observacaoPedido', 'Sem cebola')
    expect(next.pagamentos).toEqual([{ meioPagamentoId: 'pix', valor: 30 }])
    expect(next.observacaoPedido).toBe('Sem cebola')
  })

  it('limpa pagamentos tanto na troca de entrega para retirada quanto no sentido inverso', () => {
    const pagamento = [{ meioPagamentoId: 'pix', valor: 30 }]
    const entregaParaRetirada = aplicarPatchFormCheckout(
      formBase({ tipoEntrega: 'entrega', pagamentos: pagamento }),
      'tipoEntrega',
      'retirada'
    )
    const retiradaParaEntrega = aplicarPatchFormCheckout(
      formBase({ tipoEntrega: 'retirada', pagamentos: pagamento }),
      'tipoEntrega',
      'entrega'
    )

    expect(entregaParaRetirada.pagamentos).toEqual([])
    expect(retiradaParaEntrega.pagamentos).toEqual([])
  })
})

describe('filtrarMeiosPagamentoPorTipoEntrega', () => {
  const meios = [
    { id: 'ambos', ativoEntregaDelivery: true, ativoRetiradaDelivery: true },
    { id: 'entrega', ativoEntregaDelivery: true, ativoRetiradaDelivery: false },
    { id: 'retirada', ativoEntregaDelivery: false, ativoRetiradaDelivery: true },
  ]

  it('a regra de canal é a mesma da entidade: entrega ou retirada', () => {
    expect(meioDisponivelParaTipoEntrega(meios[1], 'entrega')).toBe(true)
    expect(meioDisponivelParaTipoEntrega(meios[1], 'retirada')).toBe(false)
  })

  it('mantém apenas meios habilitados para entrega', () => {
    expect(filtrarMeiosPagamentoPorTipoEntrega(meios, 'entrega').map(meio => meio.id)).toEqual([
      'ambos',
      'entrega',
    ])
  })

  it('mantém apenas meios habilitados para retirada', () => {
    expect(
      filtrarMeiosPagamentoPorTipoEntrega(meios, 'retirada').map(meio => meio.id)
    ).toEqual(['ambos', 'retirada'])
  })

  it('payload só com ativoDelivery legado vale nos dois canais', () => {
    const legado = [{ id: 'pix', ativoDelivery: true }]
    expect(filtrarMeiosPagamentoPorTipoEntrega(legado, 'entrega').map(meio => meio.id)).toEqual([
      'pix',
    ])
    expect(filtrarMeiosPagamentoPorTipoEntrega(legado, 'retirada').map(meio => meio.id)).toEqual([
      'pix',
    ])
  })

  it('sem flag nenhuma o meio não aparece', () => {
    const semFlag = [{ id: 'pix' }]
    expect(filtrarMeiosPagamentoPorTipoEntrega(semFlag, 'entrega')).toEqual([])
    expect(filtrarMeiosPagamentoPorTipoEntrega(semFlag, 'retirada')).toEqual([])
  })
})
