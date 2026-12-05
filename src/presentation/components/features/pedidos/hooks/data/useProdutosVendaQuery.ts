'use client'

import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData } from '@tanstack/react-query'
import type { Produto as ProdutoEntity } from '@/src/domain/entities/Produto'
import {
  DEBOUNCE_BUSCA_CATALOGO_VENDA_MS,
  TAMANHO_PAGINA_CATALOGO_BUSCA,
  TAMANHO_PAGINA_CATALOGO_GRUPO,
  buscaCatalogoVendaAtiva,
  montarProdutosCatalogoVenda,
} from '@/src/domain/policies/pedido/CatalogoVendaPolicy'
import {
  CATALOGO_VENDA_PRODUTOS_BUSCA_KEY,
  CATALOGO_VENDA_PRODUTOS_POR_GRUPO_KEY,
  refetchCatalogoVendaSeInvalidado,
} from '@/src/presentation/cache/catalogoVendaQueryCache'
import { useSecureTenantInfiniteQuery } from '@/src/presentation/hooks/useSecureTenantInfiniteQuery'
import { fetchProdutosCatalogoPagina } from '../../novoPedidoProdutosApi'

export type ProdutosCatalogoPagina = {
  produtos: ProdutoEntity[]
  count: number
  nextOffset: number | null
}

export type UseProdutosVendaQueryParams = {
  enabled: boolean
  token: string | undefined
  menuId: string | null
  grupoSelecionadoId: string | null
  buscaProdutoTexto: string
  onProdutosGrupoCarregados: (produtos: ProdutoEntity[]) => void
}

export function useProdutosVendaQuery({
  enabled,
  token,
  menuId,
  grupoSelecionadoId,
  buscaProdutoTexto,
  onProdutosGrupoCarregados,
}: UseProdutosVendaQueryParams) {
  const [buscaDebounced, setBuscaDebounced] = useState(buscaProdutoTexto)
  useEffect(() => {
    if (!buscaCatalogoVendaAtiva(buscaProdutoTexto)) {
      setBuscaDebounced(buscaProdutoTexto)
      return
    }
    const timer = window.setTimeout(
      () => setBuscaDebounced(buscaProdutoTexto),
      DEBOUNCE_BUSCA_CATALOGO_VENDA_MS
    )
    return () => window.clearTimeout(timer)
  }, [buscaProdutoTexto])

  const buscaDigitada = buscaProdutoTexto.trim().toLowerCase()
  const buscaProdutoFiltrada = buscaDebounced.trim().toLowerCase()
  const catalogoHabilitado = enabled && !!menuId
  const emBuscaUi = buscaCatalogoVendaAtiva(buscaDigitada)
  const emBusca = buscaCatalogoVendaAtiva(buscaProdutoFiltrada)

  const buscaQuery = useSecureTenantInfiniteQuery<ProdutosCatalogoPagina, number>(
    [CATALOGO_VENDA_PRODUTOS_BUSCA_KEY, menuId, buscaProdutoFiltrada, TAMANHO_PAGINA_CATALOGO_BUSCA],
    async ({ token: tenantToken, signal }, offset) => {
      if (!menuId) {
        return { produtos: [], count: 0, nextOffset: null }
      }
      const page = await fetchProdutosCatalogoPagina(tenantToken, menuId, {
        q: buscaProdutoFiltrada,
        limit: TAMANHO_PAGINA_CATALOGO_BUSCA,
        offset,
        signal,
      })
      return {
        produtos: page.produtos,
        count: page.count,
        nextOffset: page.hasMore ? offset + TAMANHO_PAGINA_CATALOGO_BUSCA : null,
      }
    },
    {
      enabled: !!token && catalogoHabilitado && emBusca,
      initialPageParam: 0,
      getNextPageParam: lastPage => lastPage.nextOffset,
      staleTime: 1000 * 60 * 5,
      refetchOnMount: refetchCatalogoVendaSeInvalidado,
      placeholderData: keepPreviousData,
    }
  )

  const grupoQuery = useSecureTenantInfiniteQuery<ProdutosCatalogoPagina, number>(
    [CATALOGO_VENDA_PRODUTOS_POR_GRUPO_KEY, menuId, grupoSelecionadoId, TAMANHO_PAGINA_CATALOGO_GRUPO],
    async ({ token: tenantToken, signal }, offset) => {
      if (!grupoSelecionadoId || !menuId) {
        return { produtos: [], count: 0, nextOffset: null }
      }
      const page = await fetchProdutosCatalogoPagina(tenantToken, menuId, {
        grupoProdutoId: grupoSelecionadoId,
        limit: TAMANHO_PAGINA_CATALOGO_GRUPO,
        offset,
        signal,
      })
      return {
        produtos: page.produtos,
        count: page.count,
        nextOffset: page.hasMore ? offset + TAMANHO_PAGINA_CATALOGO_GRUPO : null,
      }
    },
    {
      enabled: catalogoHabilitado && !!grupoSelecionadoId && !!token && !emBuscaUi,
      initialPageParam: 0,
      getNextPageParam: lastPage => lastPage.nextOffset,
      staleTime: 1000 * 60 * 5,
      gcTime: 1000 * 60 * 15,
      retry: 1,
      refetchOnMount: refetchCatalogoVendaSeInvalidado,
    }
  )

  const produtosGrupo = useMemo(
    () => grupoQuery.data?.pages.flatMap(page => page.produtos) ?? [],
    [grupoQuery.data]
  )
  const produtosBusca = useMemo(
    () => buscaQuery.data?.pages.flatMap(page => page.produtos) ?? [],
    [buscaQuery.data]
  )

  useEffect(() => {
    if (!produtosGrupo.length) return
    onProdutosGrupoCarregados(produtosGrupo)
  }, [produtosGrupo, onProdutosGrupoCarregados])

  useEffect(() => {
    if (!produtosBusca.length) return
    onProdutosGrupoCarregados(produtosBusca)
  }, [produtosBusca, onProdutosGrupoCarregados])

  const produtosList = useMemo(
    () =>
      montarProdutosCatalogoVenda({
        menuId,
        buscaFiltrada: buscaDigitada,
        produtosBusca,
        produtosGrupo,
      }),
    [menuId, buscaDigitada, produtosBusca, produtosGrupo]
  )

  const catalogoAtivo = emBuscaUi ? buscaQuery : grupoQuery
  const buscaPendente = emBuscaUi && buscaDigitada !== buscaProdutoFiltrada
  const isLoadingBuscaProdutos =
    emBuscaUi &&
    produtosBusca.length === 0 &&
    (buscaPendente || buscaQuery.isFetching)
  const isLoadingAtual = emBuscaUi ? isLoadingBuscaProdutos : grupoQuery.isLoading

  return {
    produtosList,
    buscaProdutoFiltrada: buscaDigitada,
    isLoadingProdutosVenda: !menuId ? false : isLoadingAtual,
    isLoadingBuscaProdutos,
    isLoadingProdutos: grupoQuery.isLoading,
    produtosError: emBuscaUi ? buscaQuery.error : grupoQuery.error,
    hasNextProdutosCatalogo: Boolean(catalogoAtivo.hasNextPage),
    isFetchingNextProdutosCatalogo: catalogoAtivo.isFetchingNextPage,
    carregarProximaPaginaProdutosCatalogo: () => {
      if (!catalogoAtivo.hasNextPage || catalogoAtivo.isFetchingNextPage) return
      void catalogoAtivo.fetchNextPage()
    },
    menuCatalogoIndisponivel: enabled && !menuId,
  }
}
