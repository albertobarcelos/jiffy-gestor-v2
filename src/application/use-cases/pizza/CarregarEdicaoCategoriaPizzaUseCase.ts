import { mapearComLimite } from '@/src/application/pizza/executarComLimite'
import type { IPizzaCadastroGateway } from '@/src/application/ports/IPizzaCadastroGateway'
import {
  buildEditDraftFromLoaded,
  type PizzaCategoriaEditDraft,
} from '@/src/application/mappers/pizza/pizzaEditMappers'
import type { SaborPizzaSummary } from '@/src/shared/types/pizza'

const PAGE_LIMIT = 100

async function listarTodasPaginas<T>(
  fetchPage: (offset: number, limit: number) => Promise<{ items: T[]; count: number }>
): Promise<T[]> {
  const items: T[] = []
  let offset = 0

  while (true) {
    const page = await fetchPage(offset, PAGE_LIMIT)
    items.push(...page.items)
    const count = Number(page.count ?? items.length)
    offset += page.items.length
    if (page.items.length === 0 || offset >= count) break
  }

  return items
}

export class CarregarEdicaoCategoriaPizzaUseCase {
  constructor(private readonly pizzaGateway: IPizzaCadastroGateway) {}

  async execute(input: { token: string; categoriaId: string }): Promise<PizzaCategoriaEditDraft> {
    const { token, categoriaId } = input

    const [
      categoria,
      tamanhos,
      gruposMassasSummary,
      gruposBordasSummary,
      saboresSummary,
      complementos,
    ] = await Promise.all([
      this.pizzaGateway.buscarCategoria(token, categoriaId),
      this.pizzaGateway.listarTamanhos(token, {
        categoriaPizzaId: categoriaId,
        limit: 50,
        offset: 0,
      }),
      this.pizzaGateway.listarGruposMassas(token, {
        categoriaPizzaId: categoriaId,
        limit: 10,
        offset: 0,
      }),
      this.pizzaGateway.listarGruposBordas(token, {
        categoriaPizzaId: categoriaId,
        limit: 10,
        offset: 0,
      }),
      listarTodasPaginas<SaborPizzaSummary>((offset, limit) =>
        this.pizzaGateway.listarSabores(token, {
          categoriaPizzaId: categoriaId,
          limit,
          offset,
        })
      ),
      this.pizzaGateway.listarComplementos(token, categoriaId),
    ])

    const [grupoMassas, grupoBordas, sabores] = await Promise.all([
      gruposMassasSummary.items[0]?.id
        ? this.pizzaGateway.buscarGrupoMassas(token, gruposMassasSummary.items[0].id)
        : Promise.resolve(null),
      gruposBordasSummary.items[0]?.id
        ? this.pizzaGateway.buscarGrupoBordas(token, gruposBordasSummary.items[0].id)
        : Promise.resolve(null),
      mapearComLimite(saboresSummary, summary => this.pizzaGateway.buscarSabor(token, summary.id)),
    ])

    return buildEditDraftFromLoaded({
      categoria,
      tamanhos: tamanhos.items,
      grupoMassas,
      grupoBordas,
      sabores,
      complementos,
    })
  }
}
