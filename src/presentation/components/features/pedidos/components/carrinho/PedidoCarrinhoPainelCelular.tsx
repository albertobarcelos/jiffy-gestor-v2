'use client'

import { MdArrowBack } from 'react-icons/md'
import { PedidoProdutosCarrinhoColuna } from '../PedidoProdutosCarrinhoColuna'

export function PedidoCarrinhoPainelCelular({ onFechar }: { onFechar: () => void }) {
  return (
    <div className="absolute inset-0 z-20 flex min-h-0 flex-col overflow-hidden bg-white">
      <div className="flex shrink-0 items-center gap-2 border-b border-gray-200 px-1 py-2">
        <button
          type="button"
          onClick={onFechar}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-primary-text hover:bg-gray-100"
          aria-label="Voltar ao catálogo"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <h2 className="text-base font-semibold text-primary-text">Carrinho</h2>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <PedidoProdutosCarrinhoColuna compacto />
      </div>
    </div>
  )
}
