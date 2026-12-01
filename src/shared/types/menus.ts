/**
 * Tipos da feature Menus (snapshots de cardápio por menu).
 * Espelham os DTOs do backend `/api/v1/cardapio/menus`.
 */

export type MenuTipo = 'principal' | 'custom'

export interface Menu {
  id: string
  codigo: string
  nome: string
  descricao: string | null
  tipo: MenuTipo | string
  ativo: boolean
  empresaId: string
  dataCriacao: string
  dataAtualizacao: string
}

export interface MenuGrupoBase {
  id: string
  nome: string
  ativo?: boolean
  ordem?: number
  corHex?: string | null
  iconName?: string | null
  imagemUrl?: string | null
}

export interface MenuGrupoProduto {
  id: string
  nome: string
  ordem: number
  /** Status do snapshot neste menu. Independente de `grupoBase.ativo`. */
  ativo?: boolean
  menuId: string
  grupoBase: MenuGrupoBase
  image?: MenuProdutoImage | null
  dataCriacao: string
  dataAtualizacao: string
}

export interface UpdateMenuGrupoInput {
  nome?: string
  ativo?: boolean
}

export interface MenuProdutoGrupoResumo {
  id: string
  nome: string
  nomeBase?: string
}

export interface MenuProdutoImage {
  imageId: string
  imageUrl: string | null
}

export interface MenuProdutoComplementoItemResumo {
  id: string
  nome: string
  valor?: number
  tipoImpactoPreco?: 'aumenta' | 'diminui' | 'nenhum'
  /** Efetivo no produto deste cardápio (`ComplementoMenuConfig`). Ausente = ativo. */
  ativo?: boolean
  /** Ordem efetiva neste produto/grupo do cardápio. */
  ordem?: number
}

export interface MenuProdutoComplementoResumo {
  id: string
  nome: string
  /** Cadastro do grupo. Ausente no snapshot slim (só id/nome). */
  qtdMinima?: number
  /** Cadastro do grupo. 0 = sem teto. Ausente no snapshot slim. */
  qtdMaxima?: number
  /** Presente só em alguns GETs; a listagem do menu costuma mandar só id/nome. */
  complementos?: MenuProdutoComplementoItemResumo[]
}

export interface MenuProduto {
  id: string
  nome: string
  descricao: string | null
  valor: number
  /** Preço promocional neste cardápio (≥ 0). */
  valorPromocional: number
  /** Quando true e valorPromocional > 0, o preço vigente é o promocional. */
  promocaoAtiva: boolean
  ordem: number
  favorito: boolean
  ativo: boolean
  menu: { id: string; nome: string }
  produtoId: string
  grupoProduto: MenuProdutoGrupoResumo
  image: MenuProdutoImage | null
  gruposComplementos: MenuProdutoComplementoResumo[]
  dataCriacao: string
  dataAtualizacao: string
  /**
   * Código do cadastro base quando o snapshot do menu já incluir.
   * Preferido sobre o índice `/catalogo-index` na lista do cardápio.
   */
  codigoProduto?: string
  /** Alias legado se a API mandar `codigo` em vez de `codigoProduto`. */
  codigo?: string
  /** Futuro: permissões do PDV neste menu. Se ausente, o front usa o cadastro. */
  permiteAcrescimo?: boolean
  permiteDesconto?: boolean
  abreComplementos?: boolean
  permiteAlterarPreco?: boolean
  incideTaxa?: boolean
  /** Override neste cardápio; null = herdar do produto base. */
  tempoPreparoMinutos?: number | null
  /** Valor do cadastro base (para UI de herança). */
  tempoPreparoMinutosBase?: number | null
  /** Resolvido: override ?? base. */
  tempoPreparoMinutosEfetivo?: number | null
}

export interface PaginatedMenusResponse {
  success: boolean
  items: Menu[]
  count: number
  page?: number
  limit?: number
  totalPages?: number
  hasNext?: boolean
  hasPrevious?: boolean
}

export interface CreateMenuInput {
  nome: string
  descricao?: string | null
  codigo?: string
  tipo?: 'custom'
}

export interface UpdateMenuInput {
  nome?: string
  descricao?: string | null
  ativo?: boolean
}

export interface UpdateMenuProdutoInput {
  nome?: string
  descricao?: string | null
  valor?: number
  valorPromocional?: number
  promocaoAtiva?: boolean
  ordem?: number
  favorito?: boolean
  ativo?: boolean
  grupoProdutoId?: string
  gruposComplementosIds?: string[]
  imageId?: string | null
  /** Preparado para quando o snapshot persistir permissões do PDV. */
  permiteAcrescimo?: boolean
  permiteDesconto?: boolean
  abreComplementos?: boolean
  permiteAlterarPreco?: boolean
  incideTaxa?: boolean
  /** Override neste cardápio; `null` volta a herdar do base. */
  tempoPreparoMinutos?: number | null
}

export interface UpdateMenuProdutosBatchInput {
  add?: string[]
  remove?: string[]
  update?: Array<{ produtoId: string } & UpdateMenuProdutoInput>
}

/** Resumo do menu no GET do produto (`menus: [{ id, nome }]`). */
export interface ProdutoMenuResumo {
  id: string
  nome: string
}

/** PATCH `/cardapio/produtos/{id}/menus` — remove é aplicado antes do add. */
export interface UpdateProdutoMenusInput {
  add?: string[]
  remove?: string[]
}

export interface ReorderInput {
  novaPosicao: number
}

export interface ImageUploadIntentInput {
  fileName: string
  mimeType: string
  sizeInBytes: number
}

export interface ImageUploadIntentResponse {
  uploadIntentId: string
  imageId: string
  storageKey: string
  uploadUrl: string
  expiresAt: string
}
