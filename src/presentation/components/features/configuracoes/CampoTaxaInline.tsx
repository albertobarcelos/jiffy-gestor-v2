'use client'

import { useEffect, useRef } from 'react'

export function CampoTaxaInline({
  label,
  value,
  onChange,
  disabled,
  autoFocus = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  autoFocus?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!autoFocus || disabled) return
    const input = inputRef.current
    if (!input) return
    input.focus()
    input.select()
  }, [autoFocus, disabled])

  return (
    <div className="flex min-w-0 items-center rounded-md border border-gray-200 bg-white">
      <span className="pl-1.5 text-[10px] text-secondary-text">R$</span>
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={event => onChange(event.target.value)}
        onFocus={event => event.currentTarget.select()}
        onMouseUp={event => event.preventDefault()}
        className="w-full min-w-0 bg-transparent px-1 py-1 text-sm text-primary-text outline-none disabled:opacity-50"
      />
    </div>
  )
}
