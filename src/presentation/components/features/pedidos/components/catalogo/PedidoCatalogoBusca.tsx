'use client'

import { MdClear, MdSearch } from 'react-icons/md'
import { useNovoPedidoFormContext } from '../../context/NovoPedidoFormContext'
import { BUSCA_PRODUTO_INPUT_ID } from '../../hooks/form/useNovoPedidoAtalhosTeclado'

export function PedidoCatalogoBusca({ compacto = false }: { compacto?: boolean }) {
  const { buscaProdutoTexto, setBuscaProdutoTexto } = useNovoPedidoFormContext()

  return (
    <div className="relative shrink-0">
      <MdSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
      <input
        id={BUSCA_PRODUTO_INPUT_ID}
        type="text"
        autoComplete="off"
        placeholder={compacto ? 'Pesquisar produto...' : 'Pesquisar produto pelo nome...'}
        value={buscaProdutoTexto}
        onChange={e => setBuscaProdutoTexto(e.target.value)}
        className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-10 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
      />
      {buscaProdutoTexto.length > 0 ? (
        <button
          type="button"
          onClick={() => setBuscaProdutoTexto('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          aria-label="Limpar busca"
        >
          <MdClear className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  )
}
