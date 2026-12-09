import type { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import type { IPessoaCadastroRepository } from '@/src/domain/repositories/IPessoaCadastroRepository'

export class BuscarPessoaCadastroPorIdUseCase {
  constructor(private repository: IPessoaCadastroRepository) {}

  async execute(id: string): Promise<PessoaCadastro | null> {
    return this.repository.buscarPorId(id)
  }
}
