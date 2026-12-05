import type { IEntregadorCadastroGateway } from '@/src/application/ports/IEntregadorCadastroGateway'

/** Soft delete: `DELETE /delivery/entregadores/{id}`. Some da listagem; o registro permanece. */
export class ExcluirEntregadorCadastroUseCase {
  constructor(private readonly gateway: IEntregadorCadastroGateway) {}

  execute(token: string, id: string): Promise<void> {
    return this.gateway.excluir(token, id)
  }
}
