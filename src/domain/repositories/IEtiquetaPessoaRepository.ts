import type { EtiquetaPessoa } from '@/src/domain/entities/EtiquetaPessoa'

export interface IEtiquetaPessoaRepository {
  listar(): Promise<EtiquetaPessoa[]>
  criar(nome: string): Promise<EtiquetaPessoa>
  atualizar(id: string, nome: string): Promise<EtiquetaPessoa>
  excluir(id: string): Promise<void>
}
