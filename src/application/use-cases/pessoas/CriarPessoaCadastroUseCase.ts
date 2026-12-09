import { CriarPessoaCadastroSchema } from '@/src/application/dto/CriarPessoaCadastroDTO'
import type { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import type {
  CriarPessoaCadastroInput,
  IPessoaCadastroRepository,
} from '@/src/domain/repositories/IPessoaCadastroRepository'

export class CriarPessoaCadastroUseCase {
  constructor(private repository: IPessoaCadastroRepository) {}

  async execute(data: CriarPessoaCadastroInput): Promise<PessoaCadastro> {
    const validado = CriarPessoaCadastroSchema.parse(data)
    return this.repository.criar(validado)
  }
}
