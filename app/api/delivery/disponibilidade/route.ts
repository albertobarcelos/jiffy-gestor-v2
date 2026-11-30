import { NextRequest, NextResponse } from 'next/server'
import { validateRequest } from '@/src/shared/utils/validateRequest'
import { ApiClient, ApiError, mensagemLegivelApiError } from '@/src/infrastructure/api/apiClient'

/**
 * Proxy autenticado para o endpoint público de disponibilidade de agendamento
 * (`GET /api/v1/delivery/disponibilidade/:slug`). O endpoint do backend não exige
 * JWT — a autenticação aqui só garante que a chamada parte de uma sessão válida
 * do Gestor; o `slug` é o da própria empresa logada (obtido via `useEmpresaDeliveryMe`).
 */
export async function GET(request: NextRequest) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')?.trim()
    const tipoEntrega = searchParams.get('tipoEntrega')?.trim()
    const data = searchParams.get('data')?.trim()

    if (!slug) {
      return NextResponse.json({ error: 'Parâmetro "slug" é obrigatório' }, { status: 400 })
    }

    const qs = new URLSearchParams()
    if (tipoEntrega) qs.set('tipoEntrega', tipoEntrega)
    if (data) qs.set('data', data)

    const apiClient = new ApiClient()
    const response = await apiClient.request<unknown>(
      `/api/v1/delivery/disponibilidade/${encodeURIComponent(slug)}${
        qs.toString() ? `?${qs.toString()}` : ''
      }`,
      { method: 'GET' }
    )

    return NextResponse.json(response.data ?? {}, { status: response.status || 200 })
  } catch (error) {
    console.error('Erro ao buscar disponibilidade de agendamento delivery:', error)
    if (error instanceof ApiError) {
      return NextResponse.json(
        { error: mensagemLegivelApiError(error), details: error.data },
        { status: error.status }
      )
    }
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
