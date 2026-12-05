/**
 * POST de criação falhou depois de persistir outras áreas do mesmo Salvar.
 * O hook remove os rascunhos já gravados para o retry não duplicar.
 */
export class SalvarCoberturaAreasParcialError extends Error {
  readonly code = 'SALVAR_COBERTURA_AREAS_PARCIAL' as const

  constructor(
    message: string,
    readonly criadasIds: string[],
    readonly patchesOk: number,
    readonly patchesTotal: number
  ) {
    super(message)
    this.name = 'SalvarCoberturaAreasParcialError'
  }
}

export function isSalvarCoberturaAreasParcial(
  error: unknown
): error is SalvarCoberturaAreasParcialError {
  return error instanceof SalvarCoberturaAreasParcialError
}
