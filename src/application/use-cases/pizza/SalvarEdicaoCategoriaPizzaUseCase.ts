import {
  PizzaEdicaoParcialError,
  type PizzaEdicaoEtapa,
} from '@/src/application/errors/PizzaEdicaoParcialError'
import { rascunhoCategoriaPizzaDoDraft } from '@/src/application/mappers/pizza/rascunhoCategoriaPizzaDoDraft'
import { executarComLimite } from '@/src/application/pizza/executarComLimite'
import type { IPizzaCadastroGateway } from '@/src/application/ports/IPizzaCadastroGateway'
import type {
  CreateGrupoBordasPizzaInput,
  CreateGrupoMassasPizzaInput,
  UpdateGrupoBordasPizzaInput,
  UpdateGrupoMassasPizzaInput,
} from '@/src/domain/repositories/IPizzaRepository'
import { CategoriaPizza } from '@/src/domain/entities/pizza/CategoriaPizza'
import { PizzaCadastroInvalidoError } from '@/src/domain/pizza/PizzaCadastroInvalidoError'
import {
  buildUpdateCategoriaPizzaInput,
  type PizzaAdicionalEditDraft,
  type PizzaCategoriaEditDraft,
  type PizzaLinhaComplementoEditDraft,
  type PizzaSaborEditDraft,
} from '@/src/application/mappers/pizza/pizzaEditMappers'
import type { PrecoComplementoPizza, PrecoSaborTamanhoInput } from '@/src/shared/types/pizza'

function mapComplementoInput(item: PizzaLinhaComplementoEditDraft) {
  const valor = Number.isFinite(item.valor) ? Math.max(0, item.valor) : 0
  return {
    nome: item.nome.trim(),
    valor,
    tipoImpactoPreco: (valor > 0 ? 'aumenta' : 'nenhum') as 'aumenta' | 'nenhum',
    ativo: item.ativo,
  }
}

function buildComplementoDelta(
  atuais: PizzaLinhaComplementoEditDraft[],
  removidosIds: string[]
) {
  const add = atuais
    .filter(item => !item.id && item.nome.trim())
    .map(mapComplementoInput)

  const update = atuais
    .filter(item => item.id && item.nome.trim())
    .map(item => ({
      id: item.id!,
      ...mapComplementoInput(item),
    }))

  return {
    add,
    update,
    delete: removidosIds,
  }
}

function precosSaborParaApi(
  sabor: PizzaSaborEditDraft,
  tamanhoIdByLocalId: Map<string, string>
): PrecoSaborTamanhoInput[] {
  return Object.entries(sabor.precosPorTamanhoLocalId)
    .filter(([, cfg]) => cfg.enabled && cfg.valor > 0)
    .map(([localId, cfg]) => {
      const pizzaTamanhoId = tamanhoIdByLocalId.get(localId)
      if (!pizzaTamanhoId) return null
      return { pizzaTamanhoId, precoCheio: cfg.valor }
    })
    .filter((item): item is PrecoSaborTamanhoInput => item != null)
}

function precosAdicionalParaApi(
  adicional: PizzaAdicionalEditDraft,
  tamanhoIdByLocalId: Map<string, string>
): PrecoComplementoPizza[] {
  return Object.entries(adicional.precosPorTamanhoLocalId)
    .filter(([, cfg]) => cfg.enabled)
    .map(([localId, cfg]) => {
      const pizzaTamanhoId = tamanhoIdByLocalId.get(localId)
      if (!pizzaTamanhoId) return null
      return { pizzaTamanhoId, valor: Math.max(0, cfg.valor || 0) }
    })
    .filter((item): item is PrecoComplementoPizza => item != null)
}

async function executarEtapa<T>(etapa: PizzaEdicaoEtapa, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    if (error instanceof PizzaCadastroInvalidoError || error instanceof PizzaEdicaoParcialError) {
      throw error
    }
    throw new PizzaEdicaoParcialError(etapa, error)
  }
}

export class SalvarEdicaoCategoriaPizzaUseCase {
  constructor(private readonly pizzaGateway: IPizzaCadastroGateway) {}

  async execute(input: { token: string; draft: PizzaCategoriaEditDraft }): Promise<void> {
    const { token, draft } = input

    CategoriaPizza.validarRascunho(rascunhoCategoriaPizzaDoDraft(draft))

    await executarEtapa('categoria', () =>
      this.pizzaGateway.atualizarCategoria(
        token,
        draft.categoriaId,
        buildUpdateCategoriaPizzaInput(draft)
      )
    )

    const [tamanhoIdByLocalId] = await Promise.all([
      executarEtapa('tamanhos', () => this.persistirTamanhos(token, draft)),
      this.persistirMassas(token, draft),
      this.persistirBordas(token, draft),
    ])

    await Promise.all([
      this.persistirSabores(token, draft, tamanhoIdByLocalId),
      this.persistirAdicionais(token, draft, tamanhoIdByLocalId),
    ])
  }

  private async persistirTamanhos(
    token: string,
    draft: PizzaCategoriaEditDraft
  ): Promise<Map<string, string>> {
    const tamanhoIdByLocalId = new Map<string, string>()
    const grupoPizzaConfigId = draft.grupoPizzaConfigId

    await executarComLimite(draft.tamanhosRemovidosIds, tamanhoId =>
      this.pizzaGateway.excluirTamanho(token, tamanhoId)
    )

    const existentes = draft.tamanhos.filter(tamanho => tamanho.nome.trim() && tamanho.id)
    await executarComLimite(existentes, async tamanho => {
      await this.pizzaGateway.atualizarTamanho(token, tamanho.id!, {
        nome: tamanho.nome.trim(),
        quantidadePedacos: tamanho.quantidadePedacos,
        quantidadeMaximaDivisoes: tamanho.quantidadeMaximaDivisoes,
        ativo: tamanho.ativo,
      })
      tamanhoIdByLocalId.set(tamanho.localId, tamanho.id!)
    })

    const novos = draft.tamanhos.filter(tamanho => tamanho.nome.trim() && !tamanho.id)
    if (novos.length > 0 && grupoPizzaConfigId) {
      await executarComLimite(novos, async tamanho => {
        const created = await this.pizzaGateway.criarTamanho(token, {
          grupoPizzaConfigId,
          nome: tamanho.nome.trim(),
          quantidadePedacos: tamanho.quantidadePedacos,
          quantidadeMaximaDivisoes: tamanho.quantidadeMaximaDivisoes,
          ativo: tamanho.ativo,
        })
        tamanhoIdByLocalId.set(tamanho.localId, created.id)
      })
    }

    return tamanhoIdByLocalId
  }

  private async persistirMassas(token: string, draft: PizzaCategoriaEditDraft): Promise<void> {
    const massasValidas = draft.massas.filter(massa => massa.nome.trim())
    if (massasValidas.length === 0 && draft.massasRemovidasIds.length === 0) return

    await executarEtapa('massas', async () => {
      if (draft.grupoMassasId) {
        await this.pizzaGateway.atualizarGrupoMassas(token, draft.grupoMassasId, {
          massas: buildComplementoDelta(massasValidas, draft.massasRemovidasIds),
        } satisfies UpdateGrupoMassasPizzaInput)
        return
      }

      const criarMassas: CreateGrupoMassasPizzaInput = {
        nome: 'Massas',
        categoriaPizzaId: draft.categoriaId,
        obrigatorio: true,
        qtdMinima: 1,
        qtdMaxima: 1,
        ordem: 1,
        ativo: true,
        massas: massasValidas.map(mapComplementoInput),
      }
      await this.pizzaGateway.criarGrupoMassas(token, criarMassas)
    })
  }

  private async persistirBordas(token: string, draft: PizzaCategoriaEditDraft): Promise<void> {
    const bordasValidas = draft.bordas.filter(borda => borda.nome.trim())
    if (bordasValidas.length === 0 && draft.bordasRemovidasIds.length === 0) return

    await executarEtapa('bordas', async () => {
      if (draft.grupoBordasId) {
        await this.pizzaGateway.atualizarGrupoBordas(token, draft.grupoBordasId, {
          bordas: buildComplementoDelta(bordasValidas, draft.bordasRemovidasIds),
        } satisfies UpdateGrupoBordasPizzaInput)
        return
      }

      const criarBordas: CreateGrupoBordasPizzaInput = {
        nome: 'Bordas',
        categoriaPizzaId: draft.categoriaId,
        obrigatorio: true,
        qtdMinima: 1,
        qtdMaxima: 1,
        ordem: 1,
        ativo: true,
        bordas: bordasValidas.map(mapComplementoInput),
      }
      await this.pizzaGateway.criarGrupoBordas(token, criarBordas)
    })
  }

  private async persistirSabores(
    token: string,
    draft: PizzaCategoriaEditDraft,
    tamanhoIdByLocalId: Map<string, string>
  ): Promise<void> {
    const sabores = draft.sabores.filter(sabor => sabor.nome.trim())
    if (sabores.length === 0 && draft.saboresRemovidosIds.length === 0) return

    await executarEtapa('sabores', async () => {
      await executarComLimite(draft.saboresRemovidosIds, saborId =>
        this.pizzaGateway.excluirSabor(token, saborId)
      )

      await executarComLimite(sabores, async sabor => {
        const precosTamanho = precosSaborParaApi(sabor, tamanhoIdByLocalId)
        if (precosTamanho.length === 0) {
          throw new PizzaCadastroInvalidoError(
            `Informe preço em ao menos um tamanho para o sabor "${sabor.nome.trim()}"`
          )
        }

        if (sabor.id) {
          await this.pizzaGateway.atualizarSabor(token, sabor.id, {
            nome: sabor.nome.trim(),
            descricao: sabor.descricao.trim() || null,
            ativo: sabor.ativo,
            precosTamanho,
          })
          return
        }

        await this.pizzaGateway.criarSabor(token, {
          nome: sabor.nome.trim(),
          descricao: sabor.descricao.trim() || null,
          ativo: sabor.ativo,
          categoriaPizzaId: draft.categoriaId,
          precosTamanho,
        })
      })
    })
  }

  private async persistirAdicionais(
    token: string,
    draft: PizzaCategoriaEditDraft,
    tamanhoIdByLocalId: Map<string, string>
  ): Promise<void> {
    const adicionais = draft.adicionais.filter(item => item.complementoId.trim())
    if (adicionais.length === 0 && draft.adicionaisRemovidosVinculoIds.length === 0) return

    await executarEtapa('adicionais', async () => {
      await executarComLimite(draft.adicionaisRemovidosVinculoIds, vinculoId =>
        this.pizzaGateway.desvincularComplemento(token, vinculoId)
      )

      await executarComLimite(adicionais, async adicional => {
        const precos = precosAdicionalParaApi(adicional, tamanhoIdByLocalId)
        if (precos.length === 0) {
          throw new PizzaCadastroInvalidoError(
            'Configure preço em ao menos um tamanho para cada adicional vinculado'
          )
        }

        if (adicional.vinculoId) {
          await this.pizzaGateway.substituirPrecosComplemento(token, adicional.vinculoId, { precos })
          return
        }

        await this.pizzaGateway.criarComplemento(token, {
          categoriaPizzaId: draft.categoriaId,
          complementoId: adicional.complementoId,
          ativo: adicional.ativo,
          precos,
        })
      })
    })
  }
}
