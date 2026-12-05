import { describe, expect, it } from 'vitest'
import {
  agregarProdutosLancadosPorProdutoId,
  recortarDetalheVendaDashboard,
} from '@/src/infrastructure/dashboard/agregarVendasPorProdutoPdv'
import { buildDashboardVendasPeriodoCacheKey } from '@/src/infrastructure/dashboard/dashboardVendasPeriodoCache'
import { buildDashboardDeliveryPeriodoCacheKey } from '@/src/infrastructure/dashboard/buscarPedidosDeliveryPeriodoDashboard'
import { buildDashboardVendasListaCacheKey } from '@/src/infrastructure/dashboard/dashboardVendasListaPeriodoCache'

describe('agregarProdutosLancadosPorProdutoId', () => {
  it('usa o nome do lançamento e ignora removido', () => {
    const agg = agregarProdutosLancadosPorProdutoId([
      {
        produtosLancados: [
          { produtoId: 'a', quantidade: 1, valorFinal: 10, nomeProduto: 'X-Burger' },
          { produtoId: 'a', quantidade: 1, valorFinal: 10 },
          { produtoId: 'b', quantidade: 2, valorFinal: 8, removido: true },
        ],
      },
    ])

    expect(agg.get('a')).toEqual({ quantidade: 2, valorTotal: 20, nome: 'X-Burger' })
    expect(agg.has('b')).toBe(false)
  })
})

describe('buildDashboardVendasPeriodoCacheKey', () => {
  it('ignora status na chave para dashboard e relatório compartilharem o dump', () => {
    const a = new URLSearchParams('dataFinalizacaoInicial=1&dataFinalizacaoFinal=2&status=FINALIZADA')
    const b = new URLSearchParams('dataFinalizacaoInicial=1&dataFinalizacaoFinal=2')
    expect(buildDashboardVendasPeriodoCacheKey({ empresaId: 'e1', paramsComIntervalo: a })).toBe(
      buildDashboardVendasPeriodoCacheKey({ empresaId: 'e1', paramsComIntervalo: b })
    )
  })
})

describe('buildDashboardDeliveryPeriodoCacheKey', () => {
  it('isola empresa e intervalo para resumo, evolução e top produtos compartilharem o dump', () => {
    expect(
      buildDashboardDeliveryPeriodoCacheKey({ empresaId: 'e1', inicioIso: 'a', fimIso: 'b' })
    ).toBe('e1|a|b')
    expect(
      buildDashboardDeliveryPeriodoCacheKey({ empresaId: 'e1', inicioIso: 'a', fimIso: 'b' })
    ).not.toBe(
      buildDashboardDeliveryPeriodoCacheKey({ empresaId: 'e2', inicioIso: 'a', fimIso: 'b' })
    )
  })
})

describe('buildDashboardVendasListaCacheKey', () => {
  it('separa finalizada e cancelada no mesmo período', () => {
    const finalizada = buildDashboardVendasListaCacheKey({
      empresaId: 'e1',
      status: 'FINALIZADA',
      inicioIso: 'a',
      fimIso: 'b',
    })
    const cancelada = buildDashboardVendasListaCacheKey({
      empresaId: 'e1',
      status: 'CANCELADA',
      inicioIso: 'a',
      fimIso: 'b',
    })
    expect(finalizada).toBe('e1|FINALIZADA|a|b')
    expect(finalizada).not.toBe(cancelada)
  })
})

describe('recortarDetalheVendaDashboard', () => {
  it('guarda lançamento, pagamento e quem abriu e descarta o resto do GET', () => {
    const recorte = recortarDetalheVendaDashboard({
      id: 'v1',
      valorFinal: 40,
      abertoPorId: 'u1',
      abertoPor: { id: 'u1', nome: 'Ana', senha: 'x' },
      xmlFiscal: '<nfe/>',
      produtosLancados: [{ produtoId: 'p1', quantidade: 1, valorFinal: 40, nomeProduto: 'X-Burger' }],
      pagamentos: [{ id: 'pg1', valor: 40, meioPagamentoId: 'pix', cancelado: false }],
    })

    expect(recorte).toMatchObject({
      id: 'v1',
      valorFinal: 40,
      abertoPorId: 'u1',
      abertoPor: { id: 'u1' },
    })
    expect(recorte && 'xmlFiscal' in recorte).toBe(false)
    expect(recorte?.abertoPor).toEqual({ id: 'u1' })
    expect(recorte?.produtosLancados?.[0]?.nomeProduto).toBe('X-Burger')
    expect(recorte?.pagamentos?.[0]?.meioPagamentoId).toBe('pix')
  })
})
