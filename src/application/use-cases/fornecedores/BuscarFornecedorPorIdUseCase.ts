import { Fornecedor } from '@/src/domain/entities/Fornecedor'
import type { IFornecedorRepository } from '@/src/domain/repositories/IFornecedorRepository'

export class BuscarFornecedorPorIdUseCase {
  constructor(private repository: IFornecedorRepository) {}

  async execute(id: string): Promise<Fornecedor | null> {
    return this.repository.buscarFornecedorPorId(id)
  }
}
