'use client'

import { useNovoPedidoCompacto } from '../hooks/useNovoPedidoCompacto'
import { PedidoProdutosCarrinhoColuna } from './PedidoProdutosCarrinhoColuna'
import { PedidoProdutosCatalogoColuna } from './PedidoProdutosCatalogoColuna'
import { PedidoProdutosCategoriasColuna } from './PedidoProdutosCategoriasColuna'
import { PedidoProdutosStepLayoutCompacto } from './PedidoProdutosStepLayoutCompacto'

export function PedidoProdutosStepLayout() {
  const compacto = useNovoPedidoCompacto()

  if (compacto) {
    return <PedidoProdutosStepLayoutCompacto />
  }

  return (
    <div className="flex min-h-0 flex-1 gap-2">
      <PedidoProdutosCategoriasColuna />
      <PedidoProdutosCatalogoColuna />
      <PedidoProdutosCarrinhoColuna />
    </div>
  )
}
