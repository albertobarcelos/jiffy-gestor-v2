'use client'

import {
  buscaCatalogoVendaAtiva,
  catalogoVendaGradeCarregando,
} from '@/src/domain/policies/pedido/CatalogoVendaPolicy'
import type { GrupoProduto } from '@/src/domain/entities/GrupoProduto'
import { COR_HEX_GRUPO_CATALOGO_PADRAO } from '../../components/catalogo/pedidoCatalogoLayout'

export function usePedidoCatalogoColunaView(input: {
  buscaProdutoTexto: string
  grupoSelecionadoId: string | null
  grupos: GrupoProduto[]
  isLoadingGruposVenda: boolean
  isLoadingBuscaProdutos: boolean
  isLoadingProdutos: boolean
  tipoInicioPedido: 'balcao' | 'delivery'
}) {
  const emBusca = buscaCatalogoVendaAtiva(input.buscaProdutoTexto)
  const podeExibirProdutos = emBusca || !!input.grupoSelecionadoId
  const grupoSelecionado = input.grupos.find(grupo => grupo.getId() === input.grupoSelecionadoId)
  const corHexGrupo = grupoSelecionado?.getCorHex() || COR_HEX_GRUPO_CATALOGO_PADRAO
  const tituloGrade = emBusca
    ? `Resultados para "${input.buscaProdutoTexto.trim()}"`
    : `Produtos do grupo: `
  const isLoadingCatalogo = catalogoVendaGradeCarregando({
    emBusca,
    isLoadingGrupos: input.isLoadingGruposVenda,
    isLoadingBusca: input.isLoadingBuscaProdutos,
    isLoadingGrupo: input.isLoadingProdutos,
  })
  const mensagemMenuIndisponivel =
    input.tipoInicioPedido === 'delivery'
      ? 'Escolha o cardápio na engrenagem do quadro Delivery.'
      : 'Escolha o cardápio na engrenagem do quadro Balcão.'

  return {
    emBusca,
    podeExibirProdutos,
    grupoSelecionado,
    corHexGrupo,
    tituloGrade,
    isLoadingCatalogo,
    mensagemMenuIndisponivel,
  }
}
