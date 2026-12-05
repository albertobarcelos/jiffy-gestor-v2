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
          <DialogTitle>Excluir entregador da listagem?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-secondary-text">
          {nome
            ? `O cadastro de "${nome}" deixa de aparecer na lista.`
            : 'Este cadastro deixa de aparecer na lista.'}{' '}
          A exclusão é lógica: o registro permanece no histórico. Para só tirar de operação, use o
          interruptor Ativo — entregadores desativados ainda podem ser reativados.
        </p>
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
            {excluindo ? 'Excluindo…' : 'Excluir da lista'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
