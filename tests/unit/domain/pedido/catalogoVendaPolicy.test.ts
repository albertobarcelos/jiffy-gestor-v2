import { describe, expect, it } from 'vitest'
import { GrupoProduto } from '@/src/domain/entities/GrupoProduto'
import { Produto } from '@/src/domain/entities/Produto'
import {
  MIN_CARACTERES_BUSCA_CATALOGO_VENDA,
  buscaCatalogoVendaAtiva,
  catalogoVendaGradeCarregando,
  montarGruposCatalogoVenda,
  montarProdutosCatalogoVenda,
  mesclarProdutosNoCatalogo,
  resolverGrupoCatalogoSelecionadoId,
  resolverMenuCatalogoNovoPedido,
} from '@/src/domain/policies/pedido/CatalogoVendaPolicy'

function grupo(params: { id: string; nome: string; ativo?: boolean; ordem?: number }): GrupoProduto {
  return GrupoProduto.create({
    id: params.id,
    nome: params.nome,
    corHex: '#000000',
    iconName: '',
    ativo: params.ativo ?? true,
    ativoDelivery: true,
    ativoLocal: true,
    ordem: params.ordem,
  })
}

function produto(params: { id: string; nome: string; ativo?: boolean }): Produto {
  return Produto.fromJSON({
    id: params.id,
    codigoProduto: params.id,
    nome: params.nome,
    valor: 10,
    ativo: params.ativo ?? true,
  })
}

describe('CatalogoVendaPolicy', () => {
  it('considera busca ativa a partir do mínimo de caracteres', () => {
    expect(MIN_CARACTERES_BUSCA_CATALOGO_VENDA).toBe(2)
    expect(buscaCatalogoVendaAtiva('a')).toBe(false)
    expect(buscaCatalogoVendaAtiva(' ab')).toBe(true)
  })

  it('não trava a grade da busca no loading dos grupos', () => {
    expect(
      catalogoVendaGradeCarregando({
        emBusca: true,
        isLoadingGrupos: true,
        isLoadingBusca: false,
        isLoadingGrupo: true,
      })
    ).toBe(false)
    expect(
      catalogoVendaGradeCarregando({
        emBusca: true,
        isLoadingGrupos: false,
        isLoadingBusca: true,
        isLoadingGrupo: false,
      })
    ).toBe(true)
    expect(
      catalogoVendaGradeCarregando({
        emBusca: false,
        isLoadingGrupos: true,
        isLoadingBusca: false,
        isLoadingGrupo: false,
      })
    ).toBe(true)
  })

  it('na busca não mistura produtos do grupo enquanto a página ainda não chegou', () => {
    expect(
      montarProdutosCatalogoVenda({
        menuId: 'menu-1',
        buscaFiltrada: 'agua',
        produtosBusca: [],
        produtosGrupo: [produto({ id: 'p1', nome: 'Pastel' })],
      })
    ).toEqual([])
  })

  it('não monta grupos sem menu', () => {
    expect(
      montarGruposCatalogoVenda({
        menuId: null,
        gruposMenu: [grupo({ id: 'g1', nome: 'Lanches' })],
        grupoIdsComProdutosAtivos: new Set(['g1']),
      })
    ).toEqual([])
  })

  it('omite grupos inativos e, sem ids, mantém os vazios ordenados por ordem', () => {
    const result = montarGruposCatalogoVenda({
      menuId: 'menu-1',
      gruposMenu: [
        grupo({ id: 'g2', nome: 'Bebidas', ordem: 2 }),
        grupo({ id: 'g-inativo', nome: 'Inativo', ativo: false, ordem: 0 }),
        grupo({ id: 'g1', nome: 'Lanches', ordem: 1 }),
        grupo({ id: 'g-vazio', nome: 'Vazio', ordem: 3 }),
      ],
    })
    expect(result.map(item => item.getId())).toEqual(['g1', 'g2', 'g-vazio'])
  })

  it('quando há ids com produto, omite grupos vazios', () => {
    const result = montarGruposCatalogoVenda({
      menuId: 'menu-1',
      gruposMenu: [
        grupo({ id: 'g2', nome: 'Bebidas', ordem: 2 }),
        grupo({ id: 'g1', nome: 'Lanches', ordem: 1 }),
        grupo({ id: 'g-vazio', nome: 'Vazio', ordem: 3 }),
      ],
      grupoIdsComProdutosAtivos: new Set(['g1', 'g2']),
    })
    expect(result.map(item => item.getId())).toEqual(['g1', 'g2'])
  })

  it('não espera ids para montar grupos ativos', () => {
    const result = montarGruposCatalogoVenda({
      menuId: 'menu-1',
      gruposMenu: [grupo({ id: 'g1', nome: 'Lanches' })],
    })
    expect(result.map(item => item.getId())).toEqual(['g1'])
  })

  it('seleciona o primeiro grupo quando o atual é inválido', () => {
    const grupos = [grupo({ id: 'g1', nome: 'A' }), grupo({ id: 'g2', nome: 'B' })]
    expect(resolverGrupoCatalogoSelecionadoId(grupos, 'g2')).toBe('g2')
    expect(resolverGrupoCatalogoSelecionadoId(grupos, 'inexistente')).toBe('g1')
    expect(resolverGrupoCatalogoSelecionadoId([], 'g1')).toBe('g1')
  })

  it('lista só produtos ativos na ordem recebida da página', () => {
    const result = montarProdutosCatalogoVenda({
      menuId: 'menu-1',
      buscaFiltrada: '',
      produtosGrupo: [
        produto({ id: 'p2', nome: 'X-Bacon' }),
        produto({ id: 'p-off', nome: 'Inativo', ativo: false }),
        produto({ id: 'p1', nome: 'Água' }),
      ],
    })
    expect(result.map(item => item.getNome())).toEqual(['X-Bacon', 'Água'])
  })

  it('mescla produtos no mapa do catálogo sem perder os anteriores', () => {
    const p1 = produto({ id: 'p1', nome: 'A' })
    const p2 = produto({ id: 'p2', nome: 'B' })
    const next = mesclarProdutosNoCatalogo({ p1 }, [p2])
    expect(next.p1).toBe(p1)
    expect(next.p2).toBe(p2)
  })

  it('não sobrescreve produto com complementos carregados por snapshot slim da grade', () => {
    const completo = Produto.fromJSON({
      id: 'p1',
      codigoProduto: 'p1',
      nome: 'X-Bacon',
      valor: 20,
      ativo: true,
      gruposComplementos: [
        {
          id: 'g1',
          nome: 'Extras',
          complementos: [{ id: 'c1', nome: 'Bacon', valor: 3 }],
        },
      ],
    })
    const slim = produto({ id: 'p1', nome: 'X-Bacon slim' })
    const next = mesclarProdutosNoCatalogo({ p1: completo }, [slim])
    expect(next.p1).toBe(completo)
    expect(next.p1.getGruposComplementos()[0]?.complementos).toHaveLength(1)
  })

  it('delivery manual e público usam menuDeliveryId; balcão usa menuVendaGestorId', () => {
    expect(resolverMenuCatalogoNovoPedido('entrega', 'menu-delivery', 'menu-balcao')).toBe(
      'menu-delivery'
    )
    expect(resolverMenuCatalogoNovoPedido('balcao', 'menu-delivery', 'menu-balcao')).toBe(
      'menu-balcao'
    )
    expect(resolverMenuCatalogoNovoPedido('entrega', null, 'menu-balcao')).toBeNull()
  })
})
