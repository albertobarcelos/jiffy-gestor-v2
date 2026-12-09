import { NextRequest, NextResponse } from 'next/server'
import { CriarPessoaCadastroSchema } from '@/src/application/dto/CriarPessoaCadastroDTO'
import { BuscarPessoasCadastroUseCase } from '@/src/application/use-cases/pessoas/BuscarPessoasCadastroUseCase'
import { CriarPessoaCadastroUseCase } from '@/src/application/use-cases/pessoas/CriarPessoaCadastroUseCase'
import { ehPapelPessoa } from '@/src/domain/entities/PapelPessoa'
import { responderErroApi } from '@/src/infrastructure/api/responderErroApi'
import { PessoaCadastroRepository } from '@/src/infrastructure/database/repositories/PessoaCadastroRepository'
import { validateRequest } from '@/src/shared/utils/validateRequest'

/** GET /api/pessoas/cadastros */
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
    const papelParam = searchParams.get('papel')
    const papel = papelParam && ehPapelPessoa(papelParam) ? papelParam : null
    const semPapel = searchParams.get('semPapel') === 'true'
    const etiquetaId = searchParams.get('etiquetaId') || null

    const repository = new PessoaCadastroRepository(undefined, validation.tokenInfo.token)
    const result = await new BuscarPessoasCadastroUseCase(repository).execute({
      limit,
      offset,
      q,
      ativo,
      papel,
      semPapel,
      etiquetaId,
    })

    return NextResponse.json({
      items: result.pessoas.map(item => item.toJSON()),
      count: result.total,
    })
  } catch (error) {
    console.error('Erro ao buscar pessoas:', error)
    return responderErroApi(error, 'Erro ao buscar pessoas')
  }
}

/** POST /api/pessoas/cadastros — papéis opcionais no corpo. */
export async function POST(request: NextRequest) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const body = await request.json()
    const dados = CriarPessoaCadastroSchema.parse(body)
    const repository = new PessoaCadastroRepository(undefined, validation.tokenInfo.token)
    const pessoa = await new CriarPessoaCadastroUseCase(repository).execute(dados)
    return NextResponse.json(pessoa.toJSON(), { status: 201 })
  } catch (error) {
    console.error('Erro ao criar pessoa:', error)
    return responderErroApi(error, 'Erro ao criar pessoa')
  }
}
