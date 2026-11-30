import { describe, expect, it } from 'vitest'
import type { CheckoutFormData } from '@/src/application/dto/delivery-publico/CheckoutPublicoFormDTO'
import { CreatePedidoPublicoInputSchema } from '@/src/application/dto/delivery-publico/DeliveryPublicoDTO'
import {
  montarCotacaoPublico,
  montarPedidoPublico,
} from '@/src/application/mappers/MontarPedidoPublicoMapper'
import { MSG_PAGAMENTO_OBRIGATORIO_PEDIDO_PUBLICO } from '@/src/domain/policies/PagamentoObrigatorioPedidoPublico'
import {
  calcularTrocoCheckout,
  pagamentosCobremTotalCheckout,
  resolverAdicaoPagamentoCheckout,
} from '@/src/application/services/delivery-publico/checkoutPagamentos'

function formBase(overrides: Partial<CheckoutFormData> = {}): CheckoutFormData {
  return {
    tipoEntrega: 'retirada',
    telefone: '11999999999',
    telefonePaisIso2: 'BR',
    nome: 'Cliente Teste',
    modoEndereco: 'existente',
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
    apelidoEndereco: '',
    pagamentos: [{ meioPagamentoId: 'meio-pix', valor: 30.5 }],
    observacaoPedido: '',
    cpfNotaFiscal: '',
    modoTempo: 'imediato',
    slotInicio: null,
    slotFim: null,
    slotLabel: null,
    ...overrides,
  }
}

const item = {
  produtoId: 'p1',
  quantidade: 1,
  observacoes: [] as string[],
  complementos: [],
}

describe('montarPedidoPublico + CreatePedidoPublicoInputSchema', () => {
  it('monta payload válido segundo o schema Zod', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [item],
      total: 30.5,
      form: formBase(),
      tokenCotacao: 'token-teste',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const parsed = CreatePedidoPublicoInputSchema.safeParse(result.payload)
    expect(parsed.success).toBe(true)
  })

  it('não envia atribuição Peça Também no create (backend ainda não aceita)', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [
        {
          ...item,
          fonteSugestao: 'PECA_TAMBEM',
          grupoProdutoOrigemId: 'grupo-origem',
        },
      ],
      total: 30.5,
      form: formBase(),
      tokenCotacao: 'token-teste',
      sessionIdPecaTambem: 'session-xyz',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload).not.toHaveProperty('sessionIdPecaTambem')
    expect(result.payload.produtos[0]).toEqual({
      produtoId: 'p1',
      quantidade: 1,
      observacoes: [],
      complementos: [],
    })
    expect(result.payload.produtos[0]).not.toHaveProperty('fonteSugestao')
    expect(result.payload.produtos[0]).not.toHaveProperty('grupoProdutoOrigemId')
    expect(CreatePedidoPublicoInputSchema.safeParse(result.payload).success).toBe(true)
  })

  it('não envia fonteSugestao na cotação', () => {
    const result = montarCotacaoPublico({
      slug: 'loja',
      itens: [
        {
          ...item,
          fonteSugestao: 'PECA_TAMBEM',
          grupoProdutoOrigemId: 'grupo-origem',
        },
      ],
      total: 30.5,
      form: formBase(),
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.produtos[0]).toEqual({
      produtoId: 'p1',
      quantidade: 1,
      observacoes: [],
      complementos: [],
    })
    expect(result.payload.produtos[0]).not.toHaveProperty('fonteSugestao')
    expect(result.payload.produtos[0]).not.toHaveProperty('grupoProdutoOrigemId')
  })

  it('inclui CPF no cliente e documento quando completo', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [item],
      total: 30.5,
      form: formBase({ cpfNotaFiscal: '123.456.789-09' }),
      tokenCotacao: 'token-teste',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.documentoCpfCnpj).toBe('12345678909')
    expect(result.payload.cliente).toEqual({ telefone: '11999999999' })
    expect(CreatePedidoPublicoInputSchema.safeParse(result.payload).success).toBe(true)
  })

  it('rejeita CPF incompleto na montagem', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [item],
      total: 30.5,
      form: formBase({ cpfNotaFiscal: '123' }),
      tokenCotacao: 'token-teste',
    })
    expect(result.ok).toBe(false)
  })

  it('permite CPF vazio quando exigeCpfVenda é false', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [item],
      total: 30.5,
      form: formBase({ cpfNotaFiscal: '' }),
      tokenCotacao: 'token-teste',
      exigeCpfVenda: false,
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.documentoCpfCnpj).toBeUndefined()
  })

  it('expande receita de complemento para contrato UN no payload', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [
        {
          produtoId: 'p1',
          quantidade: 2,
          observacoes: [],
          complementos: [
            {
              complementoId: 'c-farinha',
              grupoComplementoId: 'g1',
              quantidade: 1,
            },
          ],
        },
      ],
      total: 59.8,
      form: formBase({ pagamentos: [{ meioPagamentoId: 'meio-pix', valor: 59.8 }] }),
      tokenCotacao: 'token-teste',
    })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.payload.produtos[0].complementos[0].quantidade).toBe(2)
  })

  it('rejeita pedido sem pagamento', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [item],
      total: 30.5,
      form: formBase({ pagamentos: [] }),
      tokenCotacao: 'token-teste',
    })
    expect(result).toEqual({
      ok: false,
      error: MSG_PAGAMENTO_OBRIGATORIO_PEDIDO_PUBLICO,
    })
  })

  it('rejeita CPF vazio quando exigeCpfVenda é true', () => {
    const result = montarPedidoPublico({
      slug: 'loja',
      itens: [item],
      total: 30.5,
      form: formBase({ cpfNotaFiscal: '' }),
      tokenCotacao: 'token-teste',
      exigeCpfVenda: true,
    })
    expect(result).toEqual({
      ok: false,
      error: 'Informe o CPF para finalizar o pedido',
    })
  })
})

describe('checkoutPagamentos (application)', () => {
  const isDinheiro = (id: string) => id === 'dinheiro'

  it('calcula troco no último lançamento em dinheiro', () => {
    expect(
      calcularTrocoCheckout(
        30,
        [
          { meioPagamentoId: 'pix', valor: 10 },
          { meioPagamentoId: 'dinheiro', valor: 50 },
        ],
        isDinheiro
      )
    ).toBe(30)
  })

  it('aceita cobertura com overpayment em dinheiro', () => {
    expect(
      pagamentosCobremTotalCheckout(
        30,
        [{ meioPagamentoId: 'dinheiro', valor: 50 }],
        isDinheiro
      )
    ).toBe(true)
  })

  it('resolve adição com cédula para troco', () => {
    const resolved = resolverAdicaoPagamentoCheckout({
      restante: 30,
      valorPagamento: null,
      ehDinheiro: true,
      precisaTroco: true,
      valorCedula: 50,
    })
    expect(resolved).toEqual({
      ok: true,
      valorLancamento: 50,
      trocoReceber: 20,
    })
  })
})
