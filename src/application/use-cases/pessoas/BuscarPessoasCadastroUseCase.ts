import type { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import type {
  BuscarPessoasCadastroParams,
  IPessoaCadastroRepository,
} from '@/src/domain/repositories/IPessoaCadastroRepository'

export class BuscarPessoasCadastroUseCase {
  constructor(private repository: IPessoaCadastroRepository) {}

  async execute(params: BuscarPessoasCadastroParams): Promise<{
    pessoas: PessoaCadastro[]
    total: number
  }> {
    return this.repository.buscar(params)
  }
}
