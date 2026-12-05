import { describe, expect, it } from 'vitest'
import type { VendaDetalheCarregadaDTO } from '@/src/application/dto/VendaDetalheCarregadaDTO'
import {
  aplicarHintKanbanNoDtoDetalhe,
  colunaKanbanDeStatusEtapa,
  colunaKanbanDeTimestampsEntrega,
  resolverColunaDetalhePedido,
  deveUsarVisaoUnicaDetalhePedido,
  modalidadeLogisticaDetalhePedido,
  pedidoDetalheEhEntrega,
  pedidoDetalheEhRetirada,
  podeReimprimirCupomNoDetalhe,
  rotuloEtapaDetalhePedido,
  rotuloTipoAtendimento,
} from '@/src/presentation/components/features/pedidos/utils/detalheVisaoUnica'

function dtoDetalhe(
  overrides: Partial<VendaDetalheCarregadaDTO> = {}
): VendaDetalheCarregadaDTO {
  return {
    origem: 'GESTOR',
    status: 'ABERTA',
    statusFiscal: null,
    clienteId: null,
    clienteNome: 'Alberto',
    produtos: [],
    pagamentos: [],
    fluxoPagamentoEntrega: 'cobrar_entregador',
    detalhesPedidoMeta: {
      statusEtapaOperacional: 'EM_PREPARO',
      tipoVenda: 'delivery',
    },
    resumoFiscal: null,
    resumoFinanceiroDetalhes: null,
    detalhesEntregaPedido: {},
    nomesUsuariosPedido: {},
    nomesMeiosPagamentoPedido: {},
    dataVenda: null,
    valorFinalVenda: 50,
    dataFinalizacaoCarregada: null,
    vendaGestorJaCancelada: false,
    observacaoPedido: null,
    irParaStep4: true,
    ...overrides,
  }
}

describe('colunaKanbanDeStatusEtapa', () => {
  it('mapeia etapas operacionais', () => {
    expect(colunaKanbanDeStatusEtapa('PENDENTE')).toBe('NOVOS_PEDIDOS')
    expect(colunaKanbanDeStatusEtapa('EM_PREPARO')).toBe('EM_PREPARO')
    expect(colunaKanbanDeStatusEtapa('PRONTO')).toBe('PRONTO_ENTREGA')
    expect(colunaKanbanDeStatusEtapa('EM_ROTA')).toBe('EM_ROTA')
    expect(colunaKanbanDeStatusEtapa('DESPACHADO')).toBe('EM_ROTA')
    expect(colunaKanbanDeStatusEtapa('FINALIZADAS')).toBe('FINALIZADAS')
    expect(colunaKanbanDeStatusEtapa('ENTREGUE')).toBe('FINALIZADAS')
    expect(colunaKanbanDeStatusEtapa(null)).toBeNull()
    expect(colunaKanbanDeStatusEtapa('ABERTA')).toBeNull()
  })
})

describe('resolverColunaDetalhePedido', () => {
  it('avança pela etapa do card quando o GET fica em preparo', () => {
    expect(
      resolverColunaDetalhePedido({
        statusEtapaOperacional: 'EM_PREPARO',
        statusEtapaOperacionalHint: 'EM_ROTA',
      })
    ).toBe('EM_ROTA')
  })

  it('avança pelos timestamps da saída para entrega', () => {
    expect(
      colunaKanbanDeTimestampsEntrega({ dataSaidaEntrega: '2026-09-10T21:00:00.000Z' })
    ).toBe('EM_ROTA')
    expect(
      resolverColunaDetalhePedido({
        statusEtapaOperacional: 'EM_PREPARO',
        detalhesEntrega: { dataSaidaEntrega: '2026-09-10T21:00:00.000Z' },
      })
    ).toBe('EM_ROTA')
  })

  it('não recua se o GET já está mais avançado que o hint', () => {
    expect(
      resolverColunaDetalhePedido({
        statusEtapaOperacional: 'EM_ROTA',
        statusEtapaOperacionalHint: 'EM_PREPARO',
      })
    ).toBe('EM_ROTA')
  })
})

describe('aplicarHintKanbanNoDtoDetalhe', () => {
  it('usa a etapa do Kanban quando o detalhe gestor atrasou', () => {
    const merged = aplicarHintKanbanNoDtoDetalhe(dtoDetalhe(), {
      statusEtapaOperacional: 'EM_ROTA',
      entregador: { id: 'ent-1', nome: 'João Motoboy', telefone: '65999998888' },
    })
    expect(merged.detalhesPedidoMeta?.statusEtapaOperacional).toBe('EM_ROTA')
    expect(merged.detalhesEntregaPedido?.entregadorNome).toBe('João Motoboy')
    expect(merged.detalhesEntregaPedido?.entregadorTelefone).toBe('65999998888')
  })

  it('não sobrescreve entregador já resolvido no GET', () => {
    const merged = aplicarHintKanbanNoDtoDetalhe(
      dtoDetalhe({
        detalhesEntregaPedido: {
          entregadorNome: 'Maria',
          entregadorTelefone: '65911112222',
        },
      }),
      { entregador: { id: 'ent-1', nome: 'João', telefone: '65999998888' } }
    )
    expect(merged.detalhesEntregaPedido?.entregadorNome).toBe('Maria')
    expect(merged.detalhesEntregaPedido?.entregadorTelefone).toBe('65911112222')
  })
})

describe('podeReimprimirCupomNoDetalhe', () => {
  it('libera reimpressão no detalhe delivery nas colunas operacionais, inclusive Novos', () => {
    expect(
      podeReimprimirCupomNoDetalhe({
        modoVisualizacao: true,
        pedidoDelivery: true,
        coluna: 'NOVOS_PEDIDOS',
      })
    ).toBe(true)
    expect(
      podeReimprimirCupomNoDetalhe({
        modoVisualizacao: true,
        pedidoDelivery: true,
        coluna: 'EM_PREPARO',
      })
    ).toBe(true)
    expect(
      podeReimprimirCupomNoDetalhe({
        modoVisualizacao: true,
        pedidoDelivery: true,
        coluna: 'PRONTO_ENTREGA',
      })
    ).toBe(true)
    expect(
      podeReimprimirCupomNoDetalhe({
        modoVisualizacao: true,
        pedidoDelivery: true,
        coluna: 'EM_ROTA',
      })
    ).toBe(true)
  })

  it('bloqueia balcão, finalizadas e wizard de criação', () => {
    expect(
      podeReimprimirCupomNoDetalhe({
        modoVisualizacao: true,
        pedidoDelivery: true,
        coluna: 'FINALIZADAS',
      })
    ).toBe(false)
    expect(
      podeReimprimirCupomNoDetalhe({
        modoVisualizacao: true,
        pedidoDelivery: false,
        coluna: 'EM_PREPARO',
      })
    ).toBe(false)
    expect(
      podeReimprimirCupomNoDetalhe({
        modoVisualizacao: false,
        pedidoDelivery: true,
        coluna: 'EM_PREPARO',
      })
    ).toBe(false)
  })
})

describe('rotuloEtapaDetalhePedido', () => {
  it('humaniza entrega e retirada em rota', () => {
    expect(rotuloEtapaDetalhePedido('EM_ROTA', 'entrega')).toBe('Em rota')
    expect(rotuloEtapaDetalhePedido('EM_ROTA', 'retirada')).toBe('Aguardando retirada')
  })
})

describe('rotuloTipoAtendimento', () => {
  it('nomeia entrega, retirada e balcão', () => {
    expect(rotuloTipoAtendimento('entrega')).toBe('Entrega')
    expect(rotuloTipoAtendimento('retirada')).toBe('Retirada')
    expect(rotuloTipoAtendimento('delivery')).toBe('Delivery')
    expect(rotuloTipoAtendimento('balcao')).toBe('Balcão')
  })
})

describe('modalidadeLogisticaDetalhePedido', () => {
  it('usa tipoEntrega e não tipoVenda=delivery', () => {
    expect(modalidadeLogisticaDetalhePedido('retirada')).toBe('retirada')
    expect(modalidadeLogisticaDetalhePedido('entrega')).toBe('entrega')
    expect(modalidadeLogisticaDetalhePedido('delivery')).toBeNull()
    expect(modalidadeLogisticaDetalhePedido(null)).toBeNull()
    expect(pedidoDetalheEhRetirada('retirada')).toBe(true)
    expect(pedidoDetalheEhEntrega('retirada')).toBe(false)
    expect(pedidoDetalheEhEntrega('entrega')).toBe(true)
    expect(pedidoDetalheEhEntrega('delivery')).toBe(false)
  })
})

describe('deveUsarVisaoUnicaDetalhePedido', () => {
  it('usa o resumo de delivery só com tipoVenda delivery', () => {
    expect(deveUsarVisaoUnicaDetalhePedido({ tipoInicioPedido: 'delivery' })).toBe(true)
    expect(deveUsarVisaoUnicaDetalhePedido({ tipoInicioPedido: 'balcao' })).toBe(false)
    expect(
      deveUsarVisaoUnicaDetalhePedido({ tipoInicioPedido: 'balcao', tipoVenda: 'delivery' })
    ).toBe(false)
    expect(deveUsarVisaoUnicaDetalhePedido({ tipoVenda: 'delivery' })).toBe(true)
    expect(deveUsarVisaoUnicaDetalhePedido({ tipoVenda: 'retirada' })).toBe(false)
    expect(deveUsarVisaoUnicaDetalhePedido({ tipoVenda: 'balcao' })).toBe(false)
  })
})
