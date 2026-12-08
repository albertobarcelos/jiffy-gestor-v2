import type { EtiquetaPessoa } from '@/src/domain/entities/EtiquetaPessoa'
import type { IEtiquetaPessoaRepository } from '@/src/domain/repositories/IEtiquetaPessoaRepository'

export class ListarEtiquetasPessoaUseCase {
  constructor(private repository: IEtiquetaPessoaRepository) {}

  async execute(): Promise<EtiquetaPessoa[]> {
    return this.repository.listar()
  }
}
