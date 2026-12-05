'use client'

import { MdCheck } from 'react-icons/md'

type PedidoToqueFeedbackProps = {
  ativo: boolean
  nonce: number
  comCheck?: boolean
}

export function PedidoToqueFeedback({
  ativo,
  nonce,
  comCheck = false,
}: PedidoToqueFeedbackProps) {
  if (!ativo) return null

  return (
    <span
      key={nonce}
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
      aria-hidden
    >
      <span className="pedido-toque-veil absolute inset-0 bg-white" />
      {comCheck ? (
        <span className="pedido-toque-check absolute inset-0 flex items-center justify-center">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm">
            <MdCheck className="h-4 w-4 text-emerald-600" />
          </span>
        </span>
      ) : null}
    </span>
  )
}
