import { NextRequest, NextResponse } from 'next/server'
import { AtualizarPessoaCadastroSchema } from '@/src/application/dto/AtualizarPessoaCadastroDTO'
import { AtualizarPessoaCadastroUseCase } from '@/src/application/use-cases/pessoas/AtualizarPessoaCadastroUseCase'
import { BuscarPessoaCadastroPorIdUseCase } from '@/src/application/use-cases/pessoas/BuscarPessoaCadastroPorIdUseCase'
import { responderErroApi } from '@/src/infrastructure/api/responderErroApi'
import { PessoaCadastroRepository } from '@/src/infrastructure/database/repositories/PessoaCadastroRepository'
import { validateRequest } from '@/src/shared/utils/validateRequest'

type Contexto = { params: Promise<{ id: string }> }

/** GET /api/pessoas/cadastros/[id] */
export async function GET(request: NextRequest, { params }: Contexto) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: 'ID da pessoa é obrigatório' }, { status: 400 })
    }

    const repository = new PessoaCadastroRepository(undefined, validation.tokenInfo.token)
    const pessoa = await new BuscarPessoaCadastroPorIdUseCase(repository).execute(id)
    if (!pessoa) {
      return NextResponse.json({ error: 'Pessoa não encontrada' }, { status: 404 })
    }
    return NextResponse.json(pessoa.toJSON())
  } catch (error) {
    console.error('Erro ao buscar pessoa:', error)
    return responderErroApi(error, 'Erro ao buscar pessoa')
  }
}

/** PATCH /api/pessoas/cadastros/[id] — não altera papéis. */
export async function PATCH(request: NextRequest, { params }: Contexto) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: 'ID da pessoa é obrigatório' }, { status: 400 })
    }

    const body = await request.json()
    const dados = AtualizarPessoaCadastroSchema.parse(body)
    const repository = new PessoaCadastroRepository(undefined, validation.tokenInfo.token)
    const pessoa = await new AtualizarPessoaCadastroUseCase(repository).execute(id, dados)
    return NextResponse.json(pessoa.toJSON())
  } catch (error) {
    console.error('Erro ao atualizar pessoa:', error)
    return responderErroApi(error, 'Erro ao atualizar pessoa')
  }
}
