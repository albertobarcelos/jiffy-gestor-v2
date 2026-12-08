import { z } from 'zod'
import type { IEtiquetaPessoaRepository } from '@/src/domain/repositories/IEtiquetaPessoaRepository'

const IdSchema = z.string().trim().min(1, 'ID da etiqueta é obrigatório')

export class ExcluirEtiquetaPessoaUseCase {
  constructor(private repository: IEtiquetaPessoaRepository) {}

  async execute(id: string): Promise<void> {
    const validado = IdSchema.parse(id)
    await this.repository.excluir(validado)
  }
}
