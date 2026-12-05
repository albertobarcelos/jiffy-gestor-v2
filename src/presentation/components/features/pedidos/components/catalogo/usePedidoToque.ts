'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const DURACAO_TOQUE_MS = 420

/**
 * Confirma toque no catálogo (categoria / produto) com um flash curto.
 * Reinicia se o mesmo item for tocado de novo.
 */
export function usePedidoToque() {
  const [toque, setToque] = useState<{ id: string; n: number } | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    []
  )

  const confirmarToque = useCallback((id: string) => {
    setToque({ id, n: Date.now() })
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setToque(null), DURACAO_TOQUE_MS)
  }, [])

  return {
    toque,
    confirmarToque,
    estaTocado: (id: string) => toque?.id === id,
  }
}
