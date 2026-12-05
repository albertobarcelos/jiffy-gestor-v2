import type { IEntregadorCadastroGateway } from '@/src/application/ports/IEntregadorCadastroGateway'

/** Liga ou desliga o entregador com `PATCH /delivery/entregadores/{id}` `{ ativo }`. */
export class AlterarStatusEntregadorCadastroUseCase {
  constructor(private readonly gateway: IEntregadorCadastroGateway) {}

  execute(token: string, input: { id: string; ativo: boolean }): Promise<void> {
    return this.gateway.atualizar(token, input.id, { ativo: input.ativo })
  }
}
