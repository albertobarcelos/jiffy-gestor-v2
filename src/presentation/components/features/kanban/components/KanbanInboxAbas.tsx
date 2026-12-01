'use client'

import type { ReactNode } from 'react'
import { MdFilterAltOff, MdFilterList } from 'react-icons/md'
import { useFaixaChipsScroll } from '@/src/presentation/hooks/useFaixaChipsScroll'
import { rotuloCurtoEtapaInbox } from '../utils/kanbanInboxLayout'
import type { KanbanColumn } from '../types'
import { KANBAN_BUTTON_COLOR, KANBAN_RAIO_CHIP_CLASS } from './kanbanToolbarTheme'

export function KanbanInboxAbas({
  colunas,
  etapaId,
  contagem,
  pendencias,
  onSelecionar,
  acaoDireita,
}: {
  colunas: readonly KanbanColumn[]
  etapaId: string | null
  contagem: (id: string) => number
  pendencias: (id: string) => number
  onSelecionar: (id: string) => void
  acaoDireita?: ReactNode
}) {
  const faixa = useFaixaChipsScroll('data-etapa-id', etapaId)

  return (
    <div className="flex w-full min-w-0 max-w-full shrink-0 items-center gap-1">
      <div className="relative min-w-0 flex-1">
        <div
          ref={faixa.faixaRef}
          role="tablist"
          aria-label="Etapa do pedido"
          className={faixa.classeFaixa}
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'none' }}
          onPointerDown={faixa.iniciarArraste}
          onPointerMove={faixa.moverArraste}
          onPointerUp={event => faixa.soltarArraste(event, onSelecionar)}
          onPointerCancel={event => faixa.soltarArraste(event, onSelecionar)}
        >
          <div className="flex w-max gap-1.5 px-2 py-1">
            {colunas.map(coluna => {
              const selecionada = coluna.id === etapaId
              const qtd = contagem(coluna.id)
              const atencao = pendencias(coluna.id)
              return (
                <button
                  key={coluna.id}
                  ref={selecionada ? faixa.itemAtivoRef : undefined}
                  type="button"
                  role="tab"
                  data-etapa-id={coluna.id}
                  aria-selected={selecionada}
                  aria-controls="kanban-inbox-lista"
                  onClick={() => faixa.cliqueItem(coluna.id, onSelecionar)}
                  className={`flex shrink-0 snap-start items-center gap-1.5 ${KANBAN_RAIO_CHIP_CLASS} px-3 py-2 text-sm font-semibold !touch-none transition-colors ${
                    selecionada
                      ? 'text-white shadow-sm'
                      : 'bg-white text-gray-700 ring-1 ring-gray-200'
                  }`}
                  style={selecionada ? { backgroundColor: KANBAN_BUTTON_COLOR } : undefined}
                >
                  <span>{rotuloCurtoEtapaInbox(coluna)}</span>
                  <span
                    className={`min-w-[1.15rem] rounded-full px-1 text-center text-[11px] tabular-nums ${
                      selecionada ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {qtd}
                  </span>
                  {atencao > 0 ? (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-red-500"
                      aria-label={`${atencao} pedidos em atenção`}
                    />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>
      </div>
      {acaoDireita ? <div className="shrink-0 pr-1.5">{acaoDireita}</div> : null}
    </div>
  )
}

export function KanbanInboxFiltroBotao({
  aberto,
  ativo,
  onToggle,
}: {
  aberto: boolean
  ativo: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={aberto}
      aria-label={aberto ? 'Ocultar filtros' : 'Filtros'}
      className={`relative flex h-9 w-9 items-center justify-center ${KANBAN_RAIO_CHIP_CLASS} shadow-sm ring-1 transition-colors ${
        aberto || ativo
          ? 'text-white ring-transparent'
          : 'bg-white text-gray-700 ring-gray-200'
      }`}
      style={aberto || ativo ? { backgroundColor: KANBAN_BUTTON_COLOR } : undefined}
    >
      {aberto ? <MdFilterAltOff size={18} aria-hidden /> : <MdFilterList size={18} aria-hidden />}
      {ativo && !aberto ? (
        <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
      ) : null}
    </button>
  )
}
