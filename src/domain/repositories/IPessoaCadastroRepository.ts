import type { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import type { PapelPessoa } from '@/src/domain/entities/PapelPessoa'

export interface BuscarPessoasCadastroParams {
  limit: number
  offset: number
  q?: string
  ativo?: boolean | null
  papel?: PapelPessoa | null
  semPapel?: boolean
  etiquetaId?: string | null
}

export interface EnderecoPessoaCadastroInput {
  rua?: string | null
  numero?: string | null
  bairro?: string | null
  cidade?: string | null
  estado?: string | null
  cep?: string | null
  complemento?: string | null
  codigoCidadeIbge?: string | null
  codigoEstadoIbge?: string | null
}

export interface CriarPessoaCadastroInput {
  nome: string
  razaoSocial?: string
  cpf?: string
  cnpj?: string
  telefone?: string
  email?: string
  nomeFantasia?: string
  indicadorInscricaoEstadual?: string
  inscricaoEstadual?: string
  ativo?: boolean
  etiquetaIds?: string[]
  papeis?: PapelPessoa[]
  endereco?: EnderecoPessoaCadastroInput
}

export interface AtualizarPessoaCadastroInput {
  nome?: string
  razaoSocial?: string | null
  cpf?: string | null
  cnpj?: string | null
  telefone?: string | null
  email?: string | null
  nomeFantasia?: string | null
  indicadorInscricaoEstadual?: string
  inscricaoEstadual?: string | null
  ativo?: boolean
  etiquetaIds?: string[]
  endereco?: EnderecoPessoaCadastroInput
}

export interface IPessoaCadastroRepository {
  buscar(params: BuscarPessoasCadastroParams): Promise<{
    pessoas: PessoaCadastro[]
    total: number
  }>
  buscarPorId(id: string): Promise<PessoaCadastro | null>
  criar(data: CriarPessoaCadastroInput): Promise<PessoaCadastro>
  atualizar(id: string, data: AtualizarPessoaCadastroInput): Promise<PessoaCadastro>
}
