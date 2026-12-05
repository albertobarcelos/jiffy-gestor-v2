'use client'

import { useEffect, useRef } from 'react'
import type { AbaDetalhesPedido } from '../types'

interface PedidoDetalhesTabsProps {
  abaSelecionada: AbaDetalhesPedido
  onAbaChange: (aba: AbaDetalhesPedido) => void
  podeExibirAbaNotaFiscal: boolean
  podeExibirAbaDadosEntrega: boolean
  bloquearAbasExcetoPagamentos?: boolean
}

const ABAS_DETALHES: Array<{
  id: AbaDetalhesPedido
  label: string
  labelCurto: string
  tabId: string
}> = [
  { id: 'infoPedido', label: 'Resumo', labelCurto: 'Resumo', tabId: 'tab-detalhes-info-pedido' },
  {
    id: 'dadosEntrega',
    label: 'Dados da Entrega',
    labelCurto: 'Entrega',
    tabId: 'tab-detalhes-dados-entrega',
  },
  {
    id: 'listaProdutos',
    label: 'Lista Produtos',
    labelCurto: 'Produtos',
    tabId: 'tab-detalhes-lista-produtos',
  },
  { id: 'pagamentos', label: 'Pagamentos', labelCurto: 'Pagamentos', tabId: 'tab-detalhes-pagamentos' },
  { id: 'notaFiscal', label: 'Nota Fiscal', labelCurto: 'NF', tabId: 'tab-detalhes-nota-fiscal' },
]

export function PedidoDetalhesTabs({
  abaSelecionada,
  onAbaChange,
  podeExibirAbaNotaFiscal,
  podeExibirAbaDadosEntrega,
  bloquearAbasExcetoPagamentos = false,
}: PedidoDetalhesTabsProps) {
  const faixaRef = useRef<HTMLDivElement>(null)
  const abaAtivaRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const faixa = faixaRef.current
    const aba = abaAtivaRef.current
    if (!faixa || !aba) return
    const faixaBox = faixa.getBoundingClientRect()
    const abaBox = aba.getBoundingClientRect()
    if (abaBox.left >= faixaBox.left + 8 && abaBox.right <= faixaBox.right - 8) return
    aba.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [abaSelecionada])

  return (
    <div className="relative mt-3 min-w-0">
      <div
        ref={faixaRef}
        className="flex min-w-0 gap-0.5 overflow-x-auto overflow-y-hidden overscroll-x-contain border-b border-gray-200 touch-pan-x [-webkit-overflow-scrolling:touch]"
        role="tablist"
        aria-label="Seções dos detalhes do pedido"
      >
        {ABAS_DETALHES.filter(aba => {
          if (aba.id === 'notaFiscal') return podeExibirAbaNotaFiscal
          if (aba.id === 'dadosEntrega') return podeExibirAbaDadosEntrega
          return true
        }).map(aba => (
          <button
            key={aba.id}
            type="button"
            role="tab"
            aria-selected={abaSelecionada === aba.id}
            id={aba.tabId}
            ref={abaSelecionada === aba.id ? abaAtivaRef : undefined}
            onClick={() => onAbaChange(aba.id)}
            disabled={bloquearAbasExcetoPagamentos && aba.id !== 'pagamentos'}
            aria-label={aba.label}
            className={`!touch-pan-x -mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${
              abaSelecionada === aba.id
                ? 'border-primary text-primary'
                : bloquearAbasExcetoPagamentos && aba.id !== 'pagamentos'
                  ? 'cursor-not-allowed border-transparent text-gray-300'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <span className="sm:hidden" aria-hidden>
              {aba.labelCurto}
            </span>
            <span className="hidden sm:inline" aria-hidden>
              {aba.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
