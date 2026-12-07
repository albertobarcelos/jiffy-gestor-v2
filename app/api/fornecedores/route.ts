import { NextRequest, NextResponse } from 'next/server'
import { CriarFornecedorSchema } from '@/src/application/dto/CriarFornecedorDTO'
import { BuscarFornecedoresUseCase } from '@/src/application/use-cases/fornecedores/BuscarFornecedoresUseCase'
import { CriarFornecedorUseCase } from '@/src/application/use-cases/fornecedores/CriarFornecedorUseCase'
import { responderErroApi } from '@/src/infrastructure/api/responderErroApi'
import { FornecedorRepository } from '@/src/infrastructure/database/repositories/FornecedorRepository'
import { validateRequest } from '@/src/shared/utils/validateRequest'

/** GET /api/fornecedores */
export async function GET(request: NextRequest) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)
    const q = searchParams.get('q') || ''
    const ativoParam = searchParams.get('ativo')
    const ativo = ativoParam !== null ? ativoParam === 'true' : null

    const repository = new FornecedorRepository(undefined, validation.tokenInfo.token)
    const result = await new BuscarFornecedoresUseCase(repository).execute({
      limit,
      offset,
      q,
      ativo,
    })

    return NextResponse.json({
      items: result.fornecedores.map(item => item.toJSON()),
      count: result.total,
    })
  } catch (error) {
    console.error('Erro ao buscar fornecedores:', error)
    return responderErroApi(error, 'Erro ao buscar fornecedores')
  }
}

/** POST /api/fornecedores — papel de fornecedor implícito na rota. */
export async function POST(request: NextRequest) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const body = await request.json()
    const dados = CriarFornecedorSchema.parse(body)
    const repository = new FornecedorRepository(undefined, validation.tokenInfo.token)
    const fornecedor = await new CriarFornecedorUseCase(repository).execute(dados)

    return NextResponse.json(fornecedor.toJSON(), { status: 201 })
  } catch (error) {
    console.error('Erro ao criar fornecedor:', error)
    return responderErroApi(error, 'Erro ao criar fornecedor')
  }
}
