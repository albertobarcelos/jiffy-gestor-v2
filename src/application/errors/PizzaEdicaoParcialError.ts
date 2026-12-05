export type PizzaEdicaoEtapa =
  | 'categoria'
  | 'tamanhos'
  | 'massas'
  | 'bordas'
  | 'sabores'
  | 'adicionais'

const ETAPA_LABEL: Record<PizzaEdicaoEtapa, string> = {
  categoria: 'os dados da categoria',
  tamanhos: 'os tamanhos',
  massas: 'as massas',
  bordas: 'as bordas',
  sabores: 'os sabores',
  adicionais: 'os adicionais',
}

export class PizzaEdicaoParcialError extends Error {
  readonly code = 'PIZZA_EDICAO_PARCIAL' as const

  constructor(
    readonly etapa: PizzaEdicaoEtapa,
    cause?: unknown
  ) {
    const causa = cause instanceof Error && cause.message.trim() ? ` ${cause.message}` : ''
    super(
      `A categoria ficou pela metade em ${ETAPA_LABEL[etapa]}.${causa} Corrija e salve de novo.`
    )
    this.name = 'PizzaEdicaoParcialError'
  }
}

export function isPizzaEdicaoParcial(error: unknown): error is PizzaEdicaoParcialError {
  return error instanceof PizzaEdicaoParcialError
}
