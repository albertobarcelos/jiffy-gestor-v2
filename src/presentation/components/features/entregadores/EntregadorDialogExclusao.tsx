'use client'

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/presentation/components/ui/dialog'

export function EntregadorDialogExclusao({
  nome,
  excluindo,
  aberto,
  onCancelar,
  onConfirmar,
}: {
  nome: string | null
  excluindo: boolean
  aberto: boolean
  onCancelar: () => void
  onConfirmar: () => void
}) {
  return (
    <Dialog open={aberto} onOpenChange={open => !open && onCancelar()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Excluir cadastro permanentemente?</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm text-secondary-text">
          <p>
            {nome
              ? `O cadastro do entregador "${nome}" será excluído de forma permanente.`
              : 'O cadastro deste entregador será excluído de forma permanente.'}
          </p>
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-700">
            Atenção: esta ação não poderá ser desfeita e não será possível recadastrar este
            entregador.
          </p>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <button
            type="button"
            onClick={onCancelar}
            disabled={excluindo}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-secondary-text"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={excluindo}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {excluindo ? 'Excluindo…' : 'Excluir permanentemente'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
