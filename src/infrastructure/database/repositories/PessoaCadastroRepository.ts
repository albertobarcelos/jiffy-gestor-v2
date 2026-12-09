import { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import type {
  AtualizarPessoaCadastroInput,
  BuscarPessoasCadastroParams,
  CriarPessoaCadastroInput,
  IPessoaCadastroRepository,
} from '@/src/domain/repositories/IPessoaCadastroRepository'
import { ApiClient, ApiError } from '@/src/infrastructure/api/apiClient'

export class PessoaCadastroRepository implements IPessoaCadastroRepository {
  private apiClient: ApiClient
  private token?: string

  constructor(apiClient?: ApiClient, token?: string) {
    this.apiClient = apiClient || new ApiClient()
    this.token = token
  }

  async buscar(params: BuscarPessoasCadastroParams): Promise<{
    pessoas: PessoaCadastro[]
    total: number
  }> {
    const { limit, offset, q = '', ativo, papel, semPapel, etiquetaId } = params
    let url = `/api/v1/pessoas/cadastros/?limit=${limit}&offset=${offset}`
    if (q) url += `&q=${encodeURIComponent(q)}`
    if (ativo !== null && ativo !== undefined) url += `&ativo=${ativo}`
    if (papel) url += `&papel=${papel}`
    if (semPapel) url += '&semPapel=true'
    if (etiquetaId) url += `&etiquetaId=${encodeURIComponent(etiquetaId)}`

    const response = await this.apiClient.request<{ items?: unknown[]; count?: number }>(url, {
      method: 'GET',
      headers: this.authHeaders(),
    })

    const items = Array.isArray(response.data.items) ? response.data.items : []
    return {
      pessoas: items.map(item => PessoaCadastro.fromJSON(comoRegistro(item))),
      total: response.data.count || 0,
    }
  }

  async buscarPorId(id: string): Promise<PessoaCadastro | null> {
    try {
      const response = await this.apiClient.request<Record<string, unknown>>(
        `/api/v1/pessoas/cadastros/${id}`,
        { method: 'GET', headers: this.authHeaders() }
      )
      if (!response.data) return null
      return PessoaCadastro.fromJSON(response.data)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null
      throw error
    }
  }

  async criar(data: CriarPessoaCadastroInput): Promise<PessoaCadastro> {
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
    if (data.papeis && data.papeis.length > 0) body.papeis = data.papeis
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
      '/api/v1/pessoas/cadastros',
      {
        method: 'POST',
        headers: { ...this.authHeaders(), 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      }
    )
    return PessoaCadastro.fromJSON(response.data)
  }

  async atualizar(id: string, data: AtualizarPessoaCadastroInput): Promise<PessoaCadastro> {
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
      `/api/v1/pessoas/cadastros/${id}`,
      {
        method: 'PATCH',
        headers: { ...this.authHeaders(), 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
      }
    )
    return PessoaCadastro.fromJSON(response.data)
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
