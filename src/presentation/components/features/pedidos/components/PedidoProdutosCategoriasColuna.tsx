'use client'

import { buscaCatalogoVendaAtiva } from '@/src/domain/policies/pedido/CatalogoVendaPolicy'
import { DinamicIcon } from '@/src/shared/utils/iconRenderer'
import { useFaixaChipsScroll } from '@/src/presentation/hooks/useFaixaChipsScroll'
import { useNovoPedidoFormContext } from '../context/NovoPedidoFormContext'
import { PedidoCatalogoGruposSkeleton } from './catalogo/PedidoCatalogoGruposSkeleton'
import { PedidoToqueFeedback } from './catalogo/PedidoToqueFeedback'
import { usePedidoToque } from './catalogo/usePedidoToque'

type PedidoProdutosCategoriasColunaProps = {
  variante?: 'coluna' | 'faixa'
}

export function PedidoProdutosCategoriasColuna({
  variante = 'coluna',
}: PedidoProdutosCategoriasColunaProps) {
  const {
    buscaProdutoTexto,
    grupoSelecionadoId,
    grupos,
    isLoadingGruposVenda,
    menuCatalogoIndisponivel,
    setBuscaProdutoTexto,
    setGrupoSelecionadoId,
    tipoInicioPedido,
  } = useNovoPedidoFormContext()

  const emBusca = buscaCatalogoVendaAtiva(buscaProdutoTexto)
  const faixa = variante === 'faixa'
  const faixaScroll = useFaixaChipsScroll('data-grupo-id', grupoSelecionadoId)
  const { toque, confirmarToque, estaTocado } = usePedidoToque()
  const mensagemMenuIndisponivel =
    tipoInicioPedido === 'delivery'
      ? 'Escolha o cardápio na engrenagem do quadro Delivery.'
      : 'Escolha o cardápio na engrenagem do quadro Balcão.'

  const selecionarGrupo = (id: string) => {
    setBuscaProdutoTexto('')
    setGrupoSelecionadoId(id)
    confirmarToque(id)
  }

  const chips = grupos.map(
    (grupo: {
      getId: () => string
      getCorHex: () => string
      getIconName: () => string
      getNome: () => string
    }) => {
      const grupoId = grupo.getId()
      const corHex = grupo.getCorHex()
      const iconName = grupo.getIconName()
      const isSelected = !emBusca && grupoSelecionadoId === grupoId
      const tocado = estaTocado(grupoId)

      return (
        <button
          key={grupoId}
          ref={faixa && isSelected ? faixaScroll.itemAtivoRef : undefined}
          type="button"
          role={faixa ? 'tab' : undefined}
          data-grupo-id={grupoId}
          aria-selected={faixa ? isSelected : undefined}
          onClick={() =>
            faixa ? faixaScroll.cliqueItem(grupoId, selecionarGrupo) : selecionarGrupo(grupoId)
          }
          className={`${
            faixa
              ? 'flex w-[4.75rem] shrink-0 snap-start cursor-pointer flex-col items-center justify-center rounded-lg border-2 px-1 py-1.5 text-center !touch-none hover:opacity-90'
              : 'flex flex-col items-center justify-center rounded-lg border-2 p-1.5 pt-2 text-center hover:opacity-90'
          } relative overflow-hidden ${tocado ? 'pedido-toque-ok' : ''}`}
          style={{
            borderColor: corHex,
            backgroundColor: isSelected ? corHex : `${corHex}15`,
            color: isSelected ? '#ffffff' : '#1f2937',
          }}
          aria-pressed={isSelected}
          aria-label={`Categoria ${grupo.getNome()}`}
        >
          <PedidoToqueFeedback ativo={tocado} nonce={toque?.n ?? 0} />
          <div className="flex h-8 w-8 shrink-0 items-center justify-center">
            <DinamicIcon
              iconName={iconName}
              color={isSelected ? '#ffffff' : corHex}
              size={faixa ? 24 : 28}
            />
          </div>
          <span
            className={`mt-0.5 line-clamp-2 w-full text-[9px] font-medium leading-tight ${
              isSelected ? 'text-white' : 'text-gray-900'
            }`}
          >
            {grupo.getNome()}
          </span>
        </button>
      )
    }
  )

  return (
    <nav
      className={
        faixa
          ? 'flex w-full min-w-0 max-w-full shrink-0 flex-col'
          : 'flex w-[100px] shrink-0 flex-col overflow-hidden rounded-lg border bg-gray-50'
      }
      aria-label="Categorias de produtos"
    >
      {faixa ? null : (
        <div className="flex shrink-0 items-center justify-center border-b border-gray-200 px-2 py-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-primary">
            Grupos
          </span>
        </div>
      )}
      {faixa ? (
        <div className="relative min-w-0 w-full max-w-full">
          <div
            ref={faixaScroll.faixaRef}
            role="tablist"
            aria-label="Grupos de produtos"
            className={`${faixaScroll.classeFaixa} rounded-lg border bg-gray-50`}
            style={{ WebkitOverflowScrolling: 'touch', touchAction: 'none' }}
            onPointerDown={faixaScroll.iniciarArraste}
            onPointerMove={faixaScroll.moverArraste}
            onPointerUp={event => faixaScroll.soltarArraste(event, selecionarGrupo)}
            onPointerCancel={event => faixaScroll.soltarArraste(event, selecionarGrupo)}
          >
            {menuCatalogoIndisponivel ? (
              <p className="px-2 py-3 text-center text-[10px] text-gray-500">{mensagemMenuIndisponivel}</p>
            ) : isLoadingGruposVenda ? (
              <div className="px-1.5 py-1">
                <PedidoCatalogoGruposSkeleton variante="faixa" />
              </div>
            ) : grupos.length === 0 ? (
              <p className="px-2 py-3 text-center text-[10px] text-gray-500">Nenhum grupo</p>
            ) : (
              <div className="flex w-max flex-nowrap gap-1.5 px-1.5 py-1.5">{chips}</div>
            )}
          </div>
        </div>
      ) : (
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-1">
          {menuCatalogoIndisponivel ? (
            <p className="px-1 py-4 text-center text-[10px] text-gray-500">{mensagemMenuIndisponivel}</p>
          ) : isLoadingGruposVenda ? (
            <PedidoCatalogoGruposSkeleton variante="coluna" />
          ) : grupos.length === 0 ? (
            <p className="px-1 py-4 text-center text-[10px] text-gray-500">Nenhum grupo</p>
          ) : (
            <div className="flex flex-col gap-1">{chips}</div>
          )}
        </div>
      )}
    </nav>
  )
}
