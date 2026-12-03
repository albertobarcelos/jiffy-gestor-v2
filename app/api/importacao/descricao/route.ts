import { NextRequest, NextResponse } from 'next/server'
import { validateRequest } from '@/src/shared/utils/validateRequest'
import { ApiError } from '@/src/infrastructure/api/apiClient'
import { headersInitProxyJiffy } from '@/src/infrastructure/api/headersProxyJiffy'

/**
 * GET /api/importacao/descricao
 * Download da planilha de descrição de importação
 * Retorna o arquivo descricao_importacao.xlsx com instruções/descrição das colunas
 */
export async function GET(request: NextRequest) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) {
      return validation.error!
    }
    const { tokenInfo } = validation

    const baseUrl = process.env.NEXT_PUBLIC_EXTERNAL_API_BASE_URL || ''
    if (!baseUrl) {
      return NextResponse.json(
        { error: 'URL base da API não configurada' },
        { status: 500 }
      )
    }

    // Fazer requisição direta para a API externa para obter o arquivo binário
    // (não podemos usar ApiClient pois ele espera JSON, e aqui precisamos de blob)
    const response = await fetch(`${baseUrl}/api/v1/importacao/descricao`, {
      method: 'GET',
      headers: headersInitProxyJiffy(request, {
        Authorization: `Bearer ${tokenInfo.token}`,
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    })

    if (!response.ok) {
      if (response.status === 401) {
        return NextResponse.json(
          { error: 'Não autenticado' },
          { status: 401 }
        )
      }

      const errorText = await response.text().catch(() => '')
      let errorMessage = `Erro ao baixar planilha de descrição: ${response.statusText}`

      try {
        const errorData = errorText ? JSON.parse(errorText) : {}
        errorMessage = errorData.message || errorData.error || errorMessage
      } catch {
        // Se não conseguir fazer parse, usa a mensagem padrão
      }

      return NextResponse.json(
        { error: errorMessage },
        { status: response.status }
      )
    }

    // Obter o arquivo como blob
    const blob = await response.blob()

    // Retornar o arquivo com headers apropriados para download
    return new NextResponse(blob, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="descricao_importacao.xlsx"',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Erro ao baixar planilha de descrição:', error)

    if (error instanceof ApiError) {
      return NextResponse.json(
        { error: error.message || 'Erro ao baixar planilha de descrição' },
        { status: error.status }
      )
    }

    return NextResponse.json(
      { error: 'Erro interno do servidor ao baixar planilha de descrição' },
      { status: 500 }
    )
  }
}

