'use client'

import type { AreaEntregaDTO } from '@/src/application/dto/delivery/CoberturaEntregaDTO'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/presentation/components/ui/dialog'

export function CoberturaDialogDesativacaoArea({
  area,
  desativando,
  onCancelar,
  onConfirmar,
}: {
  area: AreaEntregaDTO | null
  desativando: boolean
  onCancelar: () => void
  onConfirmar: () => void
}) {
  return (
    <Dialog open={area != null} onOpenChange={open => !open && onCancelar()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Desativar área de entrega?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-secondary-text">
          A área{' '}
          <span className="font-semibold text-primary-text">
            {area?.nome?.trim() || 'sem nome'}
          </span>{' '}
          será desativada. Endereços dentro dela deixam de receber cotação. Você pode reativá-la
          depois pelo interruptor.
        </p>
        <DialogFooter className="gap-2 sm:gap-2">
          <button
            type="button"
            onClick={onCancelar}
            disabled={desativando}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-secondary-text"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={desativando}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {desativando ? 'Desativando…' : 'Desativar'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
