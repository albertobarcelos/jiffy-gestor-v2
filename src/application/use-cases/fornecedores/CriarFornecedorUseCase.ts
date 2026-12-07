import { CriarFornecedorSchema } from '@/src/application/dto/CriarFornecedorDTO'
import { Fornecedor } from '@/src/domain/entities/Fornecedor'
import type {
  CriarFornecedorInput,
  IFornecedorRepository,
} from '@/src/domain/repositories/IFornecedorRepository'

export class CriarFornecedorUseCase {
  constructor(private repository: IFornecedorRepository) {}

  async execute(data: CriarFornecedorInput): Promise<Fornecedor> {
    const validado = CriarFornecedorSchema.parse(data)
    return this.repository.criarFornecedor(validado)
  }
}
