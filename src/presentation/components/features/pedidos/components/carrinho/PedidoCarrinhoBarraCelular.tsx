'use client'

import { MdChevronRight, MdShoppingCart } from 'react-icons/md'
import { transformarParaReal } from '@/src/shared/utils/formatters'
import { useNovoPedidoFormContext } from '../../context/NovoPedidoFormContext'

export function PedidoCarrinhoBarraCelular({ onAbrir }: { onAbrir: () => void }) {
  const { produtos, totalProdutos } = useNovoPedidoFormContext()
  const qtdItens = produtos.filter(produto => !produto.removido).length

  return (
    <button
      type="button"
      onClick={onAbrir}
      className="flex h-12 w-full shrink-0 items-center justify-between gap-3 rounded-xl bg-primary px-3 text-left text-white shadow-sm active:opacity-90"
      aria-label={
        qtdItens > 0
          ? `Abrir carrinho, ${qtdItens} ${qtdItens === 1 ? 'item' : 'itens'}, total ${transformarParaReal(totalProdutos)}`
          : 'Abrir carrinho vazio'
      }
    >
      <span className="flex min-w-0 items-center gap-2">
        <MdShoppingCart className="h-5 w-5 shrink-0" aria-hidden />
        <span className="truncate text-sm font-semibold">
          {qtdItens > 0
            ? `${qtdItens} ${qtdItens === 1 ? 'item' : 'itens'}`
            : 'Carrinho'}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <span className="text-sm font-semibold tabular-nums">
          {qtdItens > 0 ? transformarParaReal(totalProdutos) : 'Vazio'}
        </span>
        <MdChevronRight className="h-5 w-5" aria-hidden />
      </span>
    </button>
  )
}
