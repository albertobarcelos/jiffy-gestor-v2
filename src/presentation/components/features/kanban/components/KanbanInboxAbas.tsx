'use client'

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { MdFilterAltOff, MdFilterList } from 'react-icons/md'
import { rotuloCurtoEtapaInbox } from '../utils/kanbanInboxLayout'
import type { KanbanColumn } from '../types'
import { KANBAN_BUTTON_COLOR, KANBAN_RAIO_CHIP_CLASS } from './kanbanToolbarTheme'

const ARRASTE_MINIMO_PX = 10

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
  const faixaRef = useRef<HTMLDivElement>(null)
  const abaAtivaRef = useRef<HTMLButtonElement | null>(null)
  const arrasteRef = useRef<{
    pointerId: number
    inicioX: number
    scrollInicial: number
    moveu: boolean
    etapaId: string | null
  } | null>(null)
  const ignorarCliqueRef = useRef(false)

  useEffect(() => {
    const faixa = faixaRef.current
    const aba = abaAtivaRef.current
    if (!faixa || !aba) return
    const faixaBox = faixa.getBoundingClientRect()
    const abaBox = aba.getBoundingClientRect()
    if (abaBox.left >= faixaBox.left + 8 && abaBox.right <= faixaBox.right - 8) return
    aba.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [etapaId])

  const etapaDoAlvo = (target: EventTarget | null): string | null => {
    if (!(target instanceof Element)) return null
    return target.closest('[data-etapa-id]')?.getAttribute('data-etapa-id') ?? null
  }

  const iniciarArraste = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const faixa = faixaRef.current
    if (!faixa || faixa.scrollWidth <= faixa.clientWidth + 1) return
    arrasteRef.current = {
      pointerId: event.pointerId,
      inicioX: event.clientX,
      scrollInicial: faixa.scrollLeft,
      moveu: false,
      etapaId: etapaDoAlvo(event.target),
    }
    try {
      if (!faixa.hasPointerCapture(event.pointerId)) {
        faixa.setPointerCapture(event.pointerId)
      }
    } catch {
      /* pointer sintético ou já solto */
    }
  }

  const moverArraste = (event: ReactPointerEvent<HTMLDivElement>) => {
    const arraste = arrasteRef.current
    const faixa = faixaRef.current
    if (!arraste || !faixa || arraste.pointerId !== event.pointerId) return
    const delta = event.clientX - arraste.inicioX
    if (Math.abs(delta) > ARRASTE_MINIMO_PX && !arraste.moveu) {
      arraste.moveu = true
      ignorarCliqueRef.current = true
    }
    if (!arraste.moveu) return
    event.preventDefault()
    faixa.scrollLeft = arraste.scrollInicial - delta
  }

  const soltarArraste = (event: ReactPointerEvent<HTMLDivElement>) => {
    const arraste = arrasteRef.current
    const faixa = faixaRef.current
    if (!arraste || arraste.pointerId !== event.pointerId) return
    if (faixa?.hasPointerCapture(event.pointerId)) {
      faixa.releasePointerCapture(event.pointerId)
    }
    const escolher =
      event.type !== 'pointercancel' && !arraste.moveu ? arraste.etapaId : null
    if (!arraste.moveu) ignorarCliqueRef.current = false
    arrasteRef.current = null
    if (escolher) onSelecionar(escolher)
  }

  return (
    <div className="flex w-full min-w-0 max-w-full shrink-0 items-center gap-1">
      <div className="relative min-w-0 flex-1">
        <div
          ref={faixaRef}
          role="tablist"
          aria-label="Etapa do pedido"
          className="w-full min-w-0 max-w-full cursor-grab touch-none overflow-x-auto overflow-y-hidden overscroll-x-contain select-none active:cursor-grabbing [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ WebkitOverflowScrolling: 'touch', touchAction: 'none' }}
          onPointerDown={iniciarArraste}
          onPointerMove={moverArraste}
          onPointerUp={soltarArraste}
          onPointerCancel={soltarArraste}
        >
          <div className="flex w-max gap-1.5 px-2 py-1">
            {colunas.map(coluna => {
              const selecionada = coluna.id === etapaId
              const qtd = contagem(coluna.id)
              const atencao = pendencias(coluna.id)
              return (
                <button
                  key={coluna.id}
                  ref={selecionada ? abaAtivaRef : undefined}
                  type="button"
                  role="tab"
                  data-etapa-id={coluna.id}
                  aria-selected={selecionada}
                  aria-controls="kanban-inbox-lista"
                  onClick={() => {
                    if (ignorarCliqueRef.current) {
                      ignorarCliqueRef.current = false
                      return
                    }
                    onSelecionar(coluna.id)
                  }}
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
