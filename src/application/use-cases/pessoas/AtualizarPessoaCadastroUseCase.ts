import { AtualizarPessoaCadastroSchema } from '@/src/application/dto/AtualizarPessoaCadastroDTO'
import type { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import type {
  AtualizarPessoaCadastroInput,
  IPessoaCadastroRepository,
} from '@/src/domain/repositories/IPessoaCadastroRepository'

export class AtualizarPessoaCadastroUseCase {
  constructor(private repository: IPessoaCadastroRepository) {}

  async execute(id: string, data: AtualizarPessoaCadastroInput): Promise<PessoaCadastro> {
    const validado = AtualizarPessoaCadastroSchema.parse(data)
    return this.repository.atualizar(id, validado)
  }
}
