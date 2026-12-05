export type RegraPrecoMultiplosSabores = 'proporcional' | 'maior'

export type CategoriaPizzaProps = {
  id: string
  nome: string
  ordem: number
  corHex: string
  iconName: string
  regraPrecoMultiplosSabores: RegraPrecoMultiplosSabores
  ativoLocal: boolean
  ativo: boolean
  permiteDesconto: boolean
  permiteAcrescimo: boolean
  impressorasIds: string[]
  imagemUrl: string | null
  dataCriacao: string
  dataAtualizacao: string
}
