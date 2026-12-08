import { EtiquetaPessoaNomeSchema } from '@/src/application/dto/EtiquetaPessoaDTO'
import type { EtiquetaPessoa } from '@/src/domain/entities/EtiquetaPessoa'
import type { IEtiquetaPessoaRepository } from '@/src/domain/repositories/IEtiquetaPessoaRepository'

export class AtualizarEtiquetaPessoaUseCase {
  constructor(private repository: IEtiquetaPessoaRepository) {}

  async execute(id: string, data: { nome: string }): Promise<EtiquetaPessoa> {
    const validado = EtiquetaPessoaNomeSchema.parse(data)
    return this.repository.atualizar(id, validado.nome)
  }
}
