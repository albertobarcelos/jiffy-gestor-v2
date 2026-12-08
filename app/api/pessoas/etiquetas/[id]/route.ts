import { NextRequest, NextResponse } from 'next/server'
import { EtiquetaPessoaNomeSchema } from '@/src/application/dto/EtiquetaPessoaDTO'
import { AtualizarEtiquetaPessoaUseCase } from '@/src/application/use-cases/etiquetas-pessoa/AtualizarEtiquetaPessoaUseCase'
import { ExcluirEtiquetaPessoaUseCase } from '@/src/application/use-cases/etiquetas-pessoa/ExcluirEtiquetaPessoaUseCase'
import { responderErroApi } from '@/src/infrastructure/api/responderErroApi'
import { EtiquetaPessoaRepository } from '@/src/infrastructure/database/repositories/EtiquetaPessoaRepository'
import { validateRequest } from '@/src/shared/utils/validateRequest'

type Contexto = { params: Promise<{ id: string }> }

/** PATCH /api/pessoas/etiquetas/[id] */
export async function PATCH(request: NextRequest, { params }: Contexto) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: 'ID da etiqueta é obrigatório' }, { status: 400 })
    }

    const body = await request.json()
    const dados = EtiquetaPessoaNomeSchema.parse(body)
    const repository = new EtiquetaPessoaRepository(undefined, validation.tokenInfo.token)
    const etiqueta = await new AtualizarEtiquetaPessoaUseCase(repository).execute(id, dados)
    return NextResponse.json(etiqueta.toJSON())
  } catch (error) {
    console.error('Erro ao atualizar etiqueta:', error)
    return responderErroApi(error, 'Erro ao atualizar etiqueta')
  }
}

/** DELETE /api/pessoas/etiquetas/[id] */
export async function DELETE(request: NextRequest, { params }: Contexto) {
  try {
    const validation = validateRequest(request)
    if (!validation.valid || !validation.tokenInfo) return validation.error!

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: 'ID da etiqueta é obrigatório' }, { status: 400 })
    }

    const repository = new EtiquetaPessoaRepository(undefined, validation.tokenInfo.token)
    await new ExcluirEtiquetaPessoaUseCase(repository).execute(id)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    console.error('Erro ao excluir etiqueta:', error)
    return responderErroApi(error, 'Erro ao excluir etiqueta')
  }
}
