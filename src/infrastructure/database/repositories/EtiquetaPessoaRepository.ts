import { EtiquetaPessoa } from '@/src/domain/entities/EtiquetaPessoa'
import type { IEtiquetaPessoaRepository } from '@/src/domain/repositories/IEtiquetaPessoaRepository'
import { ApiClient } from '@/src/infrastructure/api/apiClient'

export class EtiquetaPessoaRepository implements IEtiquetaPessoaRepository {
  private apiClient: ApiClient
  private token?: string

  constructor(apiClient?: ApiClient, token?: string) {
    this.apiClient = apiClient || new ApiClient()
    this.token = token
  }

  async listar(): Promise<EtiquetaPessoa[]> {
    const response = await this.apiClient.request<unknown>('/api/v1/pessoas/etiquetas/', {
      method: 'GET',
      headers: this.authHeaders(),
    })
    return itensDaResposta(response.data).map(item => EtiquetaPessoa.fromJSON(comoRegistro(item)))
  }

  async criar(nome: string): Promise<EtiquetaPessoa> {
    const response = await this.apiClient.request<Record<string, unknown>>(
      '/api/v1/pessoas/etiquetas',
      {
        method: 'POST',
        headers: { ...this.authHeaders(), 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ nome }),
      }
    )
    return EtiquetaPessoa.fromJSON(response.data)
  }

  async atualizar(id: string, nome: string): Promise<EtiquetaPessoa> {
    const response = await this.apiClient.request<Record<string, unknown>>(
      `/api/v1/pessoas/etiquetas/${id}`,
      {
        method: 'PATCH',
        headers: { ...this.authHeaders(), 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ nome }),
      }
    )
    return EtiquetaPessoa.fromJSON(response.data)
  }

  async excluir(id: string): Promise<void> {
    await this.apiClient.request<unknown>(`/api/v1/pessoas/etiquetas/${id}`, {
      method: 'DELETE',
      headers: this.authHeaders(),
    })
  }

  private authHeaders(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {}
  }
}

function itensDaResposta(data: unknown): unknown[] {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items
  }
  return []
}

function comoRegistro(valor: unknown): Record<string, unknown> {
  if (!valor || typeof valor !== 'object') return {}
  return valor as Record<string, unknown>
}
