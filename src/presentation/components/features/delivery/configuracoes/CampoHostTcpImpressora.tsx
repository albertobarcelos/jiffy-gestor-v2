'use client'

import { useEffect, useState } from 'react'
import { ipv4Valido, sanitizarRascunhoIpv4 } from '@/src/domain/estacao-impressao/tcpPrinterRef'

type CampoHostTcpImpressoraProps = {
  host: string
  disabled?: boolean
  ariaLabel: string
  onHostValido: (host: string) => void
}

export function CampoHostTcpImpressora({
  host,
  disabled,
  ariaLabel,
  onHostValido,
}: CampoHostTcpImpressoraProps) {
  const [focado, setFocado] = useState(false)
  const [rascunho, setRascunho] = useState(host)

  useEffect(() => {
    if (!focado) setRascunho(host)
  }, [host, focado])

  return (
    <input
      aria-label={ariaLabel}
      value={rascunho}
      disabled={disabled}
      type="text"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      enterKeyHint="done"
      onFocus={() => setFocado(true)}
      onChange={e => {
        const next = sanitizarRascunhoIpv4(e.target.value)
        setRascunho(next)
        if (ipv4Valido(next)) onHostValido(next)
      }}
      onBlur={() => {
        setFocado(false)
        if (ipv4Valido(rascunho)) {
          onHostValido(rascunho)
          return
        }
        setRascunho(host)
      }}
      placeholder="192.168.0.10"
      className="h-9 w-40 rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-secondary"
    />
  )
}
