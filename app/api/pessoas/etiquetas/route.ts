import { NextRequest, NextResponse } from 'next/server'
import { EtiquetaPessoaNomeSchema } from '@/src/application/dto/EtiquetaPessoaDTO'
import { CriarEtiquetaPessoaUseCase } from '@/src/application/use-cases/etiquetas-pessoa/CriarEtiquetaPessoaUseCase'
import { ListarEtiquetasPessoaUseCase } from '@/src/application/use-cases/etiquetas-pessoa/ListarEtiquetasPessoaUseCase'
import { responderErroApi } from '@/src/infrastructure/api/responderErroApi'
import { EtiquetaPessoaRepository } from '@/src/infrastructure/database/repositories/EtiquetaPessoaRepository'
import { validateRequest } from '@/src/shared/utils/validateRequest'

/** GET /api/pessoas/etiquetas */
export async function GET(request: NextRequest) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const repository = new EtiquetaPessoaRepository(undefined, validation.tokenInfo.token)
    const etiquetas = await new ListarEtiquetasPessoaUseCase(repository).execute()
    return NextResponse.json({ items: etiquetas.map(item => item.toJSON()) })
  } catch (error) {
    console.error('Erro ao listar etiquetas:', error)
    return responderErroApi(error, 'Erro ao listar etiquetas')
  }
}

/** POST /api/pessoas/etiquetas */
export async function POST(request: NextRequest) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const body = await request.json()
    const dados = EtiquetaPessoaNomeSchema.parse(body)
    const repository = new EtiquetaPessoaRepository(undefined, validation.tokenInfo.token)
    const etiqueta = await new CriarEtiquetaPessoaUseCase(repository).execute(dados)
    return NextResponse.json(etiqueta.toJSON(), { status: 201 })
  } catch (error) {
    console.error('Erro ao criar etiqueta:', error)
    return responderErroApi(error, 'Erro ao criar etiqueta')
  }
}
