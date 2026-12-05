/** Vínculo de grupos de complementos no snapshot do menu ou no cadastro base. */
export interface IVinculoGrupoComplementoProdutoGateway {
  atualizarNoMenu(input: {
    token: string
    menuId: string
    produtoId: string
    gruposComplementosIds: string[]
  }): Promise<void>
  atualizarNoCadastro(input: {
    token: string
    produtoId: string
    gruposComplementosIds: string[]
  }): Promise<void>
  removerDoCadastro(input: {
    token: string
    produtoId: string
    grupoComplementoId: string
  }): Promise<void>
}
