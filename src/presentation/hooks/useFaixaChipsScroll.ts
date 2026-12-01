'use client'

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'

const ARRASTE_MINIMO_PX = 10

const CLASSE_FAIXA_CHIPS_SCROLL =
  'faixa-chips-scroll w-full min-w-0 max-w-full cursor-pointer touch-none overflow-x-auto overflow-y-hidden overscroll-x-contain select-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

/**
 * Mesmo gesto das etapas da inbox: arrastar a faixa; toque curto seleciona.
 */
export function useFaixaChipsScroll(dataAttr: string, selecionadoId: string | null) {
  const faixaRef = useRef<HTMLDivElement>(null)
  const itemAtivoRef = useRef<HTMLButtonElement | null>(null)
  const arrasteRef = useRef<{
    pointerId: number
    inicioX: number
    scrollInicial: number
    moveu: boolean
    itemId: string | null
  } | null>(null)
  const ignorarCliqueRef = useRef(false)

  useEffect(() => {
    const faixa = faixaRef.current
    const item = itemAtivoRef.current
    if (!faixa || !item) return
    const faixaBox = faixa.getBoundingClientRect()
    const itemBox = item.getBoundingClientRect()
    if (itemBox.left >= faixaBox.left + 8 && itemBox.right <= faixaBox.right - 8) return
    item.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [selecionadoId])

  const idDoAlvo = (target: EventTarget | null): string | null => {
    if (!(target instanceof Element)) return null
    return target.closest(`[${dataAttr}]`)?.getAttribute(dataAttr) ?? null
  }

  const marcarSegurando = (ativo: boolean) => {
    faixaRef.current?.toggleAttribute('data-segurando', ativo)
  }

  const iniciarArraste = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const faixa = faixaRef.current
    if (!faixa) return
    arrasteRef.current = {
      pointerId: event.pointerId,
      inicioX: event.clientX,
      scrollInicial: faixa.scrollLeft,
      moveu: false,
      itemId: idDoAlvo(event.target),
    }
    marcarSegurando(true)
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

  const soltarArraste = (
    event: ReactPointerEvent<HTMLDivElement>,
    onSelecionar: (id: string) => void
  ) => {
    const arraste = arrasteRef.current
    const faixa = faixaRef.current
    if (!arraste || arraste.pointerId !== event.pointerId) return
    if (faixa?.hasPointerCapture(event.pointerId)) {
      faixa.releasePointerCapture(event.pointerId)
    }
    marcarSegurando(false)
    const escolher =
      event.type !== 'pointercancel' && !arraste.moveu ? arraste.itemId : null
    if (!arraste.moveu) ignorarCliqueRef.current = false
    arrasteRef.current = null
    if (escolher) onSelecionar(escolher)
  }

  const cliqueItem = (id: string, onSelecionar: (id: string) => void) => {
    if (ignorarCliqueRef.current) {
      ignorarCliqueRef.current = false
      return
    }
    onSelecionar(id)
  }

  return {
    faixaRef,
    itemAtivoRef,
    classeFaixa: CLASSE_FAIXA_CHIPS_SCROLL,
    iniciarArraste,
    moverArraste,
    soltarArraste,
    cliqueItem,
  }
}
