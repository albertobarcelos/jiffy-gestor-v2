import { AtualizarFornecedorSchema } from '@/src/application/dto/AtualizarFornecedorDTO'
import { Fornecedor } from '@/src/domain/entities/Fornecedor'
import type {
  AtualizarFornecedorInput,
  IFornecedorRepository,
} from '@/src/domain/repositories/IFornecedorRepository'

export class AtualizarFornecedorUseCase {
  constructor(private repository: IFornecedorRepository) {}

  async execute(id: string, data: AtualizarFornecedorInput): Promise<Fornecedor> {
    const validado = AtualizarFornecedorSchema.parse(data)
    return this.repository.atualizarFornecedor(id, validado)
  }
}
