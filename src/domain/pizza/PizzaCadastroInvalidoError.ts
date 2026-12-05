export class PizzaCadastroInvalidoError extends Error {
  readonly code = 'PIZZA_CADASTRO_INVALIDO' as const

  constructor(message: string) {
    super(message)
    this.name = 'PizzaCadastroInvalidoError'
  }
}

export function isPizzaCadastroInvalido(error: unknown): error is PizzaCadastroInvalidoError {
  return error instanceof PizzaCadastroInvalidoError
}
