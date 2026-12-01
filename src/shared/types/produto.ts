/**
 * Campos mutáveis de um Produto que podem ser enviados via PATCH para a API.
 */
export type ProdutoPatch = Partial<{
  nome: string
  valor: number
  ativo: boolean
  favorito: boolean
  permiteAcrescimo: boolean
  permiteDesconto: boolean
  abreComplementos: boolean
  permiteAlterarPreco: boolean
  incideTaxa: boolean
  ativoDelivery: boolean
  /** Tempo médio de preparo em minutos; `null` limpa o valor. */
  tempoPreparoMinutos: number | null
  /** PATCH do cadastro base — backend espera `grupoId`. */
  grupoId: string
  /** Apenas atualização otimista no cache; não enviar à API. */
  nomeGrupo: string
}>

/**
 * Campos booleanos do produto que têm toggle na lista.
 */
export type ToggleField =
  | 'favorito'
  | 'permiteAcrescimo'
  | 'permiteDesconto'
  | 'abreComplementos'
  | 'permiteAlterarPreco'
  | 'incideTaxa'
