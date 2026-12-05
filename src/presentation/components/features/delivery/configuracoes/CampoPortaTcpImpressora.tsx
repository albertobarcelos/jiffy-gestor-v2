'use client'

import { useEffect, useState } from 'react'
import { portaTcpValida, sanitizarRascunhoPorta } from '@/src/domain/estacao-impressao/tcpPrinterRef'

type CampoPortaTcpImpressoraProps = {
  porta: number | null
  disabled?: boolean
  ariaLabel: string
  onPortaValida: (porta: number) => void
}

export function CampoPortaTcpImpressora({
  porta,
  disabled,
  ariaLabel,
  onPortaValida,
}: CampoPortaTcpImpressoraProps) {
  const [focado, setFocado] = useState(false)
  const [rascunho, setRascunho] = useState(porta != null ? String(porta) : '')

  useEffect(() => {
    if (!focado) setRascunho(porta != null ? String(porta) : '')
  }, [porta, focado])

  return (
    <input
      aria-label={ariaLabel}
      value={rascunho}
      disabled={disabled}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="done"
      placeholder="9100"
      onFocus={() => setFocado(true)}
      onChange={e => {
        setRascunho(sanitizarRascunhoPorta(e.target.value))
      }}
      onKeyDown={e => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
      onBlur={() => {
        setFocado(false)
        const valida = portaTcpValida(rascunho)
        if (valida != null) {
          onPortaValida(valida)
          return
        }
        setRascunho(porta != null ? String(porta) : '')
      }}
      className="h-9 w-20 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-secondary"
    />
  )
}
