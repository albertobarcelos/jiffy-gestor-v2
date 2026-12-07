import { Fornecedor } from '@/src/domain/entities/Fornecedor'
import type {
  AtualizarFornecedorInput,
  BuscarFornecedoresParams,
  CriarFornecedorInput,
  IFornecedorRepository,
} from '@/src/domain/repositories/IFornecedorRepository'
import { ApiClient, ApiError } from '@/src/infrastructure/api/apiClient'

export class FornecedorRepository implements IFornecedorRepository {
  private apiClient: ApiClient
  private token?: string

  constructor(apiClient?: ApiClient, token?: string) {
    this.apiClient = apiClient || new ApiClient()
    this.token = token
  }

  async buscarFornecedores(params: BuscarFornecedoresParams): Promise<{
    fornecedores: Fornecedor[]
    total: number
  }> {
    const { limit, offset, q = '', ativo } = params
    let url = `/api/v1/pessoas/fornecedores/?limit=${limit}&offset=${offset}`
    if (q) url += `&q=${encodeURIComponent(q)}`
    if (ativo !== null && ativo !== undefined) url += `&ativo=${ativo}`

    const response = await this.apiClient.request<{ items?: unknown[]; count?: number }>(url, {
      method: 'GET',
      headers: this.authHeaders(),
    })

    const items = Array.isArray(response.data.items) ? response.data.items : []
    return {
      fornecedores: items.map(item => Fornecedor.fromJSON(comoRegistro(item))),
      total: response.data.count || 0,
    }
  }

  async buscarFornecedorPorId(id: string): Promise<Fornecedor | null> {
    try {
      const response = await this.apiClient.request<Record<string, unknown>>(
        `/api/v1/pessoas/fornecedores/${id}`,
        { method: 'GET', headers: this.authHeaders() }
      )
      if (!response.data) return null
      return Fornecedor.fromJSON(response.data)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  }

  async criarFornecedor(data: CriarFornecedorInput): Promise<Fornecedor> {
    const indicadorIe = data.indicadorInscricaoEstadual?.trim() || '9'
    const inscricao = data.inscricaoEstadual?.trim() || 'ISENTO'
    const body: Record<string, unknown> = {
      nome: data.nome,
      razaoSocial: data.razaoSocial || '',
      cpf: data.cpf || '',
      cnpj: data.cnpj || '',
      telefone: data.telefone || null,
      email: data.email || '',
      nomeFantasia: data.nomeFantasia || '',
      indicadorInscricaoEstadual: indicadorIe,
      inscricaoEstadual: inscricao,
      ativo: data.ativo !== undefined ? data.ativo : true,
    }
    if (data.etiquetaIds) body.etiquetaIds = data.etiquetaIds
    if (data.endereco) {
      body.endereco = {
        rua: data.endereco.rua || '',
        numero: data.endereco.numero || '',
        bairro: data.endereco.bairro || '',
        cidade: data.endereco.cidade || '',
        estado: data.endereco.estado || '',
        cep: data.endereco.cep || '',
        complemento: data.endereco.complemento || '',
      }
    }

    const response = await this.apiClient.request<Record<string, unknown>>(
      '/api/v1/pessoas/fornecedores',
      {
        method: 'POST',
        headers: { ...this.authHeaders(), 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      }
    )
    return Fornecedor.fromJSON(response.data)
  }

  async atualizarFornecedor(id: string, data: AtualizarFornecedorInput): Promise<Fornecedor> {
    const body: Record<string, unknown> = {}
    if (data.nome) body.nome = data.nome
    if (data.razaoSocial !== undefined) body.razaoSocial = limparTexto(data.razaoSocial)
    if ('cpf' in data) body.cpf = limparTexto(data.cpf)
    if ('cnpj' in data) body.cnpj = limparTexto(data.cnpj)
    if (data.telefone !== undefined) body.telefone = data.telefone
    if (data.email !== undefined) body.email = limparTexto(data.email)
    if (data.nomeFantasia !== undefined) body.nomeFantasia = limparTexto(data.nomeFantasia)
    if (data.indicadorInscricaoEstadual !== undefined) {
      body.indicadorInscricaoEstadual = data.indicadorInscricaoEstadual
    }
    if (data.inscricaoEstadual !== undefined) body.inscricaoEstadual = data.inscricaoEstadual
    if (data.ativo !== undefined) body.ativo = data.ativo
    if (data.etiquetaIds) body.etiquetaIds = data.etiquetaIds
    if (data.endereco) {
      const vazio = (valor: string | null | undefined) =>
        valor === null || (typeof valor === 'string' && valor.trim() === '') ? '' : (valor ?? '')
      body.endereco = {
        rua: vazio(data.endereco.rua),
        numero: vazio(data.endereco.numero),
        bairro: vazio(data.endereco.bairro),
        cidade: vazio(data.endereco.cidade),
        estado: data.endereco.estado?.trim() ?? '',
        cep: vazio(data.endereco.cep),
        complemento: vazio(data.endereco.complemento),
      }
    }

    const response = await this.apiClient.request<Record<string, unknown>>(
      `/api/v1/pessoas/fornecedores/${id}`,
      {
        method: 'PATCH',
        headers: { ...this.authHeaders(), 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      }
    )
    return Fornecedor.fromJSON(response.data)
  }

  private authHeaders(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {}
  }
}

function limparTexto(valor: string | null | undefined): string | null {
  if (valor === null || (typeof valor === 'string' && valor.trim() === '')) return null
  return valor ?? null
}

function comoRegistro(valor: unknown): Record<string, unknown> {
  if (!valor || typeof valor !== 'object') return {}
  return valor as Record<string, unknown>
}
