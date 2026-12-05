'use client'

import { useState } from 'react'
import { PedidoCatalogoBusca } from './catalogo/PedidoCatalogoBusca'
import { PedidoCarrinhoBarraCelular } from './carrinho/PedidoCarrinhoBarraCelular'
import { PedidoCarrinhoPainelCelular } from './carrinho/PedidoCarrinhoPainelCelular'
import { PedidoProdutosCatalogoColuna } from './PedidoProdutosCatalogoColuna'
import { PedidoProdutosCategoriasColuna } from './PedidoProdutosCategoriasColuna'

export function PedidoProdutosStepLayoutCompacto() {
  const [carrinhoAberto, setCarrinhoAberto] = useState(false)

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <PedidoCatalogoBusca compacto />
      <PedidoProdutosCategoriasColuna variante="faixa" />
      <PedidoProdutosCatalogoColuna esconderBusca compacto />
      <PedidoCarrinhoBarraCelular onAbrir={() => setCarrinhoAberto(true)} />
      {carrinhoAberto ? (
        <PedidoCarrinhoPainelCelular onFechar={() => setCarrinhoAberto(false)} />
      ) : null}
    </div>
  )
}
