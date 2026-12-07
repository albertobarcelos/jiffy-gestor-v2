import { Fornecedor } from '@/src/domain/entities/Fornecedor'
import type {
  BuscarFornecedoresParams,
  IFornecedorRepository,
} from '@/src/domain/repositories/IFornecedorRepository'

export class BuscarFornecedoresUseCase {
  constructor(private repository: IFornecedorRepository) {}

  async execute(params: BuscarFornecedoresParams): Promise<{
    fornecedores: Fornecedor[]
    total: number
  }> {
    return this.repository.buscarFornecedores(params)
  }
}
