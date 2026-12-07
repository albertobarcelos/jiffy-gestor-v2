import { NextRequest, NextResponse } from 'next/server'
import { AtualizarFornecedorSchema } from '@/src/application/dto/AtualizarFornecedorDTO'
import { AtualizarFornecedorUseCase } from '@/src/application/use-cases/fornecedores/AtualizarFornecedorUseCase'
import { BuscarFornecedorPorIdUseCase } from '@/src/application/use-cases/fornecedores/BuscarFornecedorPorIdUseCase'
import { responderErroApi } from '@/src/infrastructure/api/responderErroApi'
import { FornecedorRepository } from '@/src/infrastructure/database/repositories/FornecedorRepository'
import { validateRequest } from '@/src/shared/utils/validateRequest'

type Contexto = { params: Promise<{ id: string }> }

/** GET /api/fornecedores/[id] */
export async function GET(request: NextRequest, { params }: Contexto) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: 'ID do fornecedor é obrigatório' }, { status: 400 })
    }

    const repository = new FornecedorRepository(undefined, validation.tokenInfo.token)
    const fornecedor = await new BuscarFornecedorPorIdUseCase(repository).execute(id)
    if (!fornecedor) {
      return NextResponse.json({ error: 'Fornecedor não encontrado' }, { status: 404 })
    }
    return NextResponse.json(fornecedor.toJSON())
  } catch (error) {
    console.error('Erro ao buscar fornecedor:', error)
    return responderErroApi(error, 'Erro ao buscar fornecedor')
  }
}

/** PATCH /api/fornecedores/[id] */
export async function PATCH(request: NextRequest, { params }: Contexto) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: 'ID do fornecedor é obrigatório' }, { status: 400 })
    }

    const body = await request.json()
    const dados = AtualizarFornecedorSchema.parse(body)
    const repository = new FornecedorRepository(undefined, validation.tokenInfo.token)
    const fornecedor = await new AtualizarFornecedorUseCase(repository).execute(id, dados)
    return NextResponse.json(fornecedor.toJSON())
  } catch (error) {
    console.error('Erro ao atualizar fornecedor:', error)
    return responderErroApi(error, 'Erro ao atualizar fornecedor')
  }
}
