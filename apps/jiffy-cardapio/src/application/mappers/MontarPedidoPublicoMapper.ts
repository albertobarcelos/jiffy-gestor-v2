import type {
  CheckoutFormData,
  PedidoPublicoCarrinhoItemInput,
} from '@/src/application/dto/delivery-publico/CheckoutPublicoFormDTO'
import type {
  CotacaoPedidoPublicoInput,
  CreatePedidoPublicoInput,
} from '@/src/application/dto/delivery-publico/DeliveryPublicoDTO'
import { DELIVERY_PAIS_TELEFONE_PADRAO } from '@/src/shared/constants/deliveryPaisesTelefone'
import {
  comporTelefoneApi,
  telefoneNacionalValido,
} from '@/src/shared/utils/deliveryTelefonePais'
import { validarPagamentosPedidoPublico } from '@/src/domain/policies/PagamentoObrigatorioPedidoPublico'
import { sincronizarComplementosQuantidadeProduto } from '@/src/domain/policies/pedido/SincronizarComplementosQuantidadeProduto'

export type MontarPedidoPublicoParams = {
  slug: string
  itens: PedidoPublicoCarrinhoItemInput[]
  total: number
  form: CheckoutFormData
  /** Preenchido após garantir o endereço no cadastro (fluxo de entrega). */
  enderecoIdEntrega?: string | null
  /**
   * Telefone já resolvido (dígitos API). Use quando o input Celular foi limpo
   * após encontrar o cliente.
   */
  telefoneApi?: string | null
  /** Quando true, CPF vazio ou incompleto bloqueia o pedido. */
  exigeCpfVenda?: boolean
  /**
   * Reservado: atribuição Peça Também no create.
   * O backend ainda não aceita — não enviar no payload.
   */
  sessionIdPecaTambem?: string | null
}

export type MontarPedidoPublicoResult =
  | { ok: true; payload: CreatePedidoPublicoInput }
  | { ok: false; error: string }

export type MontarCotacaoPublicoResult =
  | { ok: true; payload: CotacaoPedidoPublicoInput }
  | { ok: false; error: string }

type ComposicaoPedidoPublico = {
  tipoEntrega: CreatePedidoPublicoInput['tipoEntrega']
  cliente: { telefone: string; enderecoIdEntrega?: string }
  produtos: CreatePedidoPublicoInput['produtos']
  cpfDocumento: string | null
}

export function validarCpfPedidoPublico(
  cpfMascarado: string,
  exigeCpfVenda: boolean
): { ok: true; cpf: string | null } | { ok: false; error: string } {
  return extrairCpfPedido(cpfMascarado, exigeCpfVenda)
}

/** Reexport da policy de domínio — consumidores application/presentation. */
export { validarPagamentosPedidoPublico } from '@/src/domain/policies/PagamentoObrigatorioPedidoPublico'

function extrairCpfPedido(
  cpfMascarado: string,
  exigeCpfVenda: boolean
): { ok: true; cpf: string | null } | { ok: false; error: string } {
  const digits = cpfMascarado.replace(/\D/g, '').slice(0, 11)
  if (!digits) {
    if (exigeCpfVenda) {
      return { ok: false, error: 'Informe o CPF para finalizar o pedido' }
    }
    return { ok: true, cpf: null }
  }
  if (digits.length !== 11) {
    return { ok: false, error: 'Informe um CPF completo com 11 dígitos' }
  }
  return { ok: true, cpf: digits }
}

function montarComposicaoPedidoPublico({
  itens,
  form,
  enderecoIdEntrega,
  telefoneApi,
  exigeCpfVenda = false,
}: Omit<MontarPedidoPublicoParams, 'slug' | 'total'>):
  | { ok: true; composicao: ComposicaoPedidoPublico }
  | { ok: false; error: string } {
  const paisIso2 = form.telefonePaisIso2 || DELIVERY_PAIS_TELEFONE_PADRAO
  const telResolvido = (telefoneApi ?? '').replace(/\D/g, '')
  const tel =
    telResolvido.length >= 8
      ? telResolvido
      : telefoneNacionalValido(form.telefone, paisIso2)
        ? comporTelefoneApi(form.telefone, paisIso2)
        : ''

  if (tel.length < 8) {
    return { ok: false, error: 'Informe um telefone válido' }
  }
  if (itens.length === 0) {
    return { ok: false, error: 'Carrinho vazio' }
  }

  if (form.tipoEntrega === 'entrega') {
    if (form.modoEndereco === 'existente') {
      if (!form.enderecoIdSelecionado.trim() && !enderecoIdEntrega?.trim()) {
        return { ok: false, error: 'Selecione um endereço de entrega' }
      }
    } else if (!form.rua.trim() || !form.numero.trim() || !form.bairro.trim()) {
      return { ok: false, error: 'Preencha o endereço de entrega' }
    }
  }

  const cpfResult = extrairCpfPedido(form.cpfNotaFiscal, exigeCpfVenda)
  if (!cpfResult.ok) return cpfResult

  const produtos = itens.map(item => {
    const quantidade = Math.max(1, Math.floor(item.quantidade))
    // Carrinho guarda receita; cotação/UN cobra impacto × qtd do produto.
    const complementos = sincronizarComplementosQuantidadeProduto(
      item.complementos,
      quantidade
    ).map(c => ({
      complementoId: c.complementoId,
      grupoComplementoId: c.grupoComplementoId,
      quantidade: Math.max(1, Math.floor(c.quantidade)),
    }))

    // Peça Também fica só no carrinho/UI. Create/cotação não mandam
    // fonteSugestao nem grupoProdutoOrigemId até o backend aceitar.
    return {
      produtoId: item.produtoId,
      quantidade,
      observacoes: item.observacoes,
      complementos,
    }
  })

  const cliente: ComposicaoPedidoPublico['cliente'] = {
    telefone: tel,
  }

  if (form.tipoEntrega === 'entrega') {
    const idEntrega = (enderecoIdEntrega ?? form.enderecoIdSelecionado).trim()
    if (!idEntrega) {
      return { ok: false, error: 'Endereço de entrega não resolvido' }
    }
    cliente.enderecoIdEntrega = idEntrega
  }

  return {
    ok: true,
    composicao: {
      tipoEntrega: form.tipoEntrega,
      cliente,
      produtos,
      cpfDocumento: cpfResult.cpf,
    },
  }
}

/** Monta payload de cotação (composição de preço; sem atribuição Peça Também). */
export function montarCotacaoPublico(
  params: MontarPedidoPublicoParams
): MontarCotacaoPublicoResult {
  const composicao = montarComposicaoPedidoPublico(params)
  if (!composicao.ok) return composicao

  return {
    ok: true,
    payload: {
      slug: params.slug,
      tipoEntrega: composicao.composicao.tipoEntrega,
      cliente: composicao.composicao.cliente,
      produtos: composicao.composicao.produtos,
    },
  }
}

/** Monta o payload de create do pedido público a partir do checkout. */
export function montarPedidoPublico(
  params: MontarPedidoPublicoParams & { tokenCotacao: string }
): MontarPedidoPublicoResult {
  const composicao = montarComposicaoPedidoPublico(params)
  if (!composicao.ok) return composicao

  if (params.form.modoTempo === 'agendado' && !params.form.slotInicio) {
    return { ok: false, error: 'Selecione um horário para o agendamento' }
  }

  const pagamentosGate = validarPagamentosPedidoPublico(params.form.pagamentos, params.total)
  if (!pagamentosGate.ok) return pagamentosGate

  const payload: CreatePedidoPublicoInput = {
    slug: params.slug,
    origem: 'JIFFY_DELIVERY',
    tokenCotacao: params.tokenCotacao,
    tipoEntrega: composicao.composicao.tipoEntrega,
    cliente: composicao.composicao.cliente,
    produtos: composicao.composicao.produtos,
    cobrancas: params.form.pagamentos.map(p => ({
      meioPagamentoId: p.meioPagamentoId,
      valor: p.valor,
      momentoCobranca: 'na_entrega',
    })),
  }

  if (composicao.composicao.cpfDocumento) {
    payload.documentoCpfCnpj = composicao.composicao.cpfDocumento
  }

  payload.modoTempo = params.form.modoTempo
  if (params.form.modoTempo === 'agendado' && params.form.slotInicio) {
    payload.slotInicio = params.form.slotInicio
    if (params.form.slotFim) {
      payload.slotFim = params.form.slotFim
    }
  }

  // sessionIdPecaTambem: não enviar — backend homolog/prod ainda rejeita o campo.

  const obsPedido = params.form.observacaoPedido.trim()
  if (obsPedido) {
    payload.observacoes = [obsPedido]
  }

  return { ok: true, payload }
}
