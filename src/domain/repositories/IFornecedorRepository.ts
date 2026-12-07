import type { Fornecedor } from '@/src/domain/entities/Fornecedor'

export interface BuscarFornecedoresParams {
  limit: number
  offset: number
  q?: string
  ativo?: boolean | null
}

export interface EnderecoFornecedorInput {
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

export interface CriarFornecedorInput {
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
  endereco?: EnderecoFornecedorInput
}

export interface AtualizarFornecedorInput {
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
  endereco?: EnderecoFornecedorInput
}

export interface IFornecedorRepository {
  buscarFornecedores(params: BuscarFornecedoresParams): Promise<{
    fornecedores: Fornecedor[]
    total: number
  }>
  buscarFornecedorPorId(id: string): Promise<Fornecedor | null>
  criarFornecedor(data: CriarFornecedorInput): Promise<Fornecedor>
  atualizarFornecedor(id: string, data: AtualizarFornecedorInput): Promise<Fornecedor>
}
