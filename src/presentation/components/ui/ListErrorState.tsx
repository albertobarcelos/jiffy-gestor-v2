'use client'

import { cn } from '@/src/shared/utils/cn'

export type ListErrorStateProps = {
  /** Texto principal. Default cobre falha genérica de carregamento. */
  mensagem?: string
  onRetry: () => void
  className?: string
}

export function mensagemDeErroLista(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) return error.message.trim()
  if (typeof error === 'string' && error.trim()) return error.trim()
  return fallback
}

/**
 * Falha de carregamento de listagem, no lugar do vazio "Nenhum ... encontrado".
 */
export function ListErrorState({
  mensagem = 'Não foi possível carregar a lista. Tente novamente.',
  onRetry,
  className,
}: ListErrorStateProps) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center gap-3 px-4 py-12 text-center', className)}
      role="alert"
    >
      <p className="max-w-md text-sm text-error">{mensagem}</p>
      <button
        type="button"
        onClick={onRetry}
        className="h-8 rounded-lg bg-primary px-4 text-sm font-semibold text-info transition-colors hover:bg-primary/90"
      >
        Tentar novamente
      </button>
    </div>
  )
}
