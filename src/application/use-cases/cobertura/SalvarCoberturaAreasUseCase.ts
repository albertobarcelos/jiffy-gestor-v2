import type {
  AreaCoberturaCriacao,
  AreaCoberturaPatch,
} from '@/src/application/cobertura/montarSalvarCoberturaAreas'
import { SalvarCoberturaAreasParcialError } from '@/src/application/errors/SalvarCoberturaAreasParcialError'
import type { IAreaEntregaGateway } from '@/src/application/ports/IAreaEntregaGateway'
import {
  HTTP_CONCORRENCIA_PADRAO,
  mapearComLimite,
} from '@/src/application/shared/executarComLimite'

/** Mesmo teto do cadastro de pizza: volume HTTP igual ao sequencial, painel mais ágil. */
export const COBERTURA_PATCH_CONCORRENCIA = HTTP_CONCORRENCIA_PADRAO

export type SalvarCoberturaAreasInput = {
  patches: AreaCoberturaPatch[]
  criacoes: AreaCoberturaCriacao[]
}

export type ResultadoSalvarCoberturaAreas = {
  criadasIds: string[]
  patchesOk: number
  patchesTotal: number
}

/**
 * Persiste o Salvar do painel de áreas.
 * Criações ficam em série (backend rejeita sobreposição entre áreas novas).
 * PATCHes independentes rodam com teto de 4 — não há endpoint de lote.
 */
export class SalvarCoberturaAreasUseCase {
  constructor(private readonly gateway: IAreaEntregaGateway) {}

  async execute(
    token: string,
    input: SalvarCoberturaAreasInput
  ): Promise<ResultadoSalvarCoberturaAreas> {
    const criadasIds: string[] = []

    for (const criacao of input.criacoes) {
      try {
        await this.gateway.criar(token, {
          nome: criacao.nome,
          area: criacao.area,
          valorTaxa: criacao.valorTaxa,
          tempoEntregaInMinutes: criacao.tempoEntregaInMinutes,
          ativo: criacao.ativo,
        })
        criadasIds.push(criacao.id)
      } catch (error) {
        throw new SalvarCoberturaAreasParcialError(
          error instanceof Error ? error.message : 'Não foi possível criar a área.',
          criadasIds,
          0,
          input.patches.length
        )
      }
    }

    const patchResults = await mapearComLimite(
      input.patches,
      async patch => this.gateway.atualizar(token, patch.id, patch.input),
      COBERTURA_PATCH_CONCORRENCIA
    )
    const patchesOk = patchResults.filter(resultado => resultado.ok).length

    return {
      criadasIds,
      patchesOk,
      patchesTotal: input.patches.length,
    }
  }
}
