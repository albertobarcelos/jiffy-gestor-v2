export type ResultadoSalvarAreasCobertura = {
  criadasIds: string[]
  patchesOk: number
  patchesTotal: number
}

/**
 * POST de criação falhou depois de persistir outras áreas do mesmo Salvar.
 * O hook remove os rascunhos já gravados para o retry não duplicar.
 */
export class SalvarAreasCoberturaParcialError extends Error {
  readonly code = 'SALVAR_AREAS_COBERTURA_PARCIAL' as const
  readonly criadasIds: string[]
  readonly patchesOk: number
  readonly patchesTotal: number

  constructor(message: string, resultado: ResultadoSalvarAreasCobertura) {
    super(message)
    this.name = 'SalvarAreasCoberturaParcialError'
    this.criadasIds = resultado.criadasIds
    this.patchesOk = resultado.patchesOk
    this.patchesTotal = resultado.patchesTotal
  }
}

export function isSalvarAreasCoberturaParcial(
  error: unknown
): error is SalvarAreasCoberturaParcialError {
  return error instanceof SalvarAreasCoberturaParcialError
}
