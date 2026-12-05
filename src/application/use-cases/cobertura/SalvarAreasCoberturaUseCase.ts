import type {
  GeometriaCriacaoArea,
  PatchAreaCobertura,
} from '@/src/application/cobertura/montarSalvarAreasCobertura'
import {
  SalvarAreasCoberturaParcialError,
  type ResultadoSalvarAreasCobertura,
} from '@/src/application/errors/SalvarAreasCoberturaParcialError'
import type { IAreaEntregaGateway } from '@/src/application/ports/IAreaEntregaGateway'
import {
  HTTP_CONCORRENCIA_PADRAO,
  mapearComLimite,
} from '@/src/application/shared/executarComLimite'

/** Mesmo teto do cadastro de pizza: volume HTTP igual ao sequencial, painel mais ágil. */
export const COBERTURA_PATCH_CONCORRENCIA = HTTP_CONCORRENCIA_PADRAO

export type SalvarAreasCoberturaInput = {
  patches: PatchAreaCobertura[]
  criacoes: GeometriaCriacaoArea[]
}

/**
 * Persiste o Salvar do painel de áreas.
 * Criações ficam em série (backend rejeita sobreposição entre áreas novas).
 * PATCHes independentes rodam com teto de 4 — não há endpoint de lote.
 */
export class SalvarAreasCoberturaUseCase {
  constructor(private readonly gateway: IAreaEntregaGateway) {}

  async execute(
    token: string,
    input: SalvarAreasCoberturaInput
  ): Promise<ResultadoSalvarAreasCobertura> {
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
        throw new SalvarAreasCoberturaParcialError(
          error instanceof Error ? error.message : 'Não foi possível criar a área.',
          { criadasIds, patchesOk: 0, patchesTotal: input.patches.length }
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
