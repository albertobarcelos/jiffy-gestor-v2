import type {
  ListarEntregadoresCadastroParams,
  PaginaEntregadoresCadastro,
} from '@/src/application/dto/delivery/EntregadorCadastroDTO'

/**
 * Cadastro de entregadores via BFF `/api/delivery/entregadores`.
 * Listagem é summary (sem `ativo`); status vai no query `ativo` e no PATCH.
 */
export interface IEntregadorCadastroGateway {
  listarPagina(
    token: string,
    params: ListarEntregadoresCadastroParams
  ): Promise<PaginaEntregadoresCadastro>
  atualizar(token: string, id: string, input: { ativo: boolean }): Promise<void>
  excluir(token: string, id: string): Promise<void>
}
