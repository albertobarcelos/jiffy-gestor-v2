'use client'

import { Label } from '@/src/presentation/components/ui/label'
import { ShimmerLine } from '@/src/presentation/components/ui/shimmer'
import { useNovoPedidoFormContext } from '../context/NovoPedidoFormContext'
import { usePedidoCatalogoColunaView } from '../hooks/catalogo/usePedidoCatalogoColunaView'
import { PedidoCatalogoBusca } from './catalogo/PedidoCatalogoBusca'
import { PedidoCatalogoGrade } from './catalogo/PedidoCatalogoGrade'
import { PedidoCatalogoGradeSkeleton } from './catalogo/PedidoCatalogoGradeSkeleton'

type PedidoProdutosCatalogoColunaProps = {
  esconderBusca?: boolean
  compacto?: boolean
}

export function PedidoProdutosCatalogoColuna({
  esconderBusca = false,
  compacto = false,
}: PedidoProdutosCatalogoColunaProps) {
  const {
    adicionarProduto,
    buscaProdutoTexto,
    grupoSelecionadoId,
    grupos,
    isLoadingGruposVenda,
    isLoadingBuscaProdutos,
    isLoadingProdutos,
    menuCatalogoIndisponivel,
    produtosError,
    produtosList,
    tipoInicioPedido,
    hasNextProdutosCatalogo,
    isFetchingNextProdutosCatalogo,
    carregarProximaPaginaProdutosCatalogo,
  } = useNovoPedidoFormContext()

  const {
    emBusca,
    podeExibirProdutos,
    grupoSelecionado,
    corHexGrupo,
    tituloGrade,
    isLoadingCatalogo,
    mensagemMenuIndisponivel,
  } = usePedidoCatalogoColunaView({
    buscaProdutoTexto,
    grupoSelecionadoId,
    grupos,
    isLoadingGruposVenda,
    isLoadingBuscaProdutos,
    isLoadingProdutos,
    tipoInicioPedido,
  })

  return (
    <div
      className={
        compacto
          ? 'flex min-h-0 min-w-0 flex-1 flex-col gap-2'
          : 'flex min-h-0 min-w-0 flex-[3.8] basis-0 flex-col gap-2'
      }
    >
      {esconderBusca ? null : <PedidoCatalogoBusca compacto={compacto} />}

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-gray-50">
        {menuCatalogoIndisponivel ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <p className="max-w-sm text-center text-sm text-gray-600">{mensagemMenuIndisponivel}</p>
          </div>
        ) : isLoadingCatalogo || podeExibirProdutos ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-2 pb-3 pt-2">
            <Label className="mb-2 shrink-0 text-sm text-gray-600">
              {isLoadingGruposVenda && !emBusca && !grupoSelecionado ? (
                <ShimmerLine width={200} height={20} />
              ) : (
                <>
                  {tituloGrade}
                  {!emBusca && (
                    <span className="font-semibold">{grupoSelecionado?.getNome()}</span>
                  )}
                </>
              )}
            </Label>
            {isLoadingCatalogo ? (
              <PedidoCatalogoGradeSkeleton compacto={compacto} />
            ) : !emBusca && produtosError ? (
              <div className="flex flex-1 items-center justify-center py-4 text-center text-red-500">
                Erro ao carregar produtos:{' '}
                {produtosError instanceof Error ? produtosError.message : 'Erro desconhecido'}
              </div>
            ) : produtosList.length === 0 ? (
              <div className="flex flex-1 items-center justify-center py-4 text-gray-500">
                {emBusca
                  ? 'Nenhum produto encontrado'
                  : 'Nenhum produto encontrado neste grupo'}
              </div>
            ) : (
              <PedidoCatalogoGrade
                produtos={produtosList}
                corHex={corHexGrupo}
                onSelect={adicionarProduto}
                hasNextPage={hasNextProdutosCatalogo}
                isFetchingNextPage={isFetchingNextProdutosCatalogo}
                onLoadMore={carregarProximaPaginaProdutosCatalogo}
                compacto={compacto}
              />
            )}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center p-4">
            <p className="text-center text-sm text-gray-500">
              {compacto
                ? 'Selecione uma categoria acima ou pesquise pelo nome do produto'
                : 'Selecione uma categoria à esquerda ou pesquise pelo nome do produto'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
