export const ENTREGADOR_CADASTRO_LIMITE_PAGINA = 100

export type FiltroStatusEntregadorCadastro = 'Todos' | 'Ativo' | 'Desativado'

/** Item da listagem de cadastro. `ativo` no summary da API não existe — vem do filtro. */
export type EntregadorCadastroResumo = {
  id: string
  nome: string | null
  telefone: string | null
  ativo: boolean
}

export type PaginaEntregadoresCadastro = {
  items: EntregadorCadastroResumo[]
  count: number
  limit: number
  hasNext: boolean
}

export type ResultadoListaEntregadoresCadastro = {
  items: EntregadorCadastroResumo[]
  total: number
}

export type ListarEntregadoresCadastroParams = {
  limit: number
  offset: number
  q?: string
  ativo?: boolean
}
