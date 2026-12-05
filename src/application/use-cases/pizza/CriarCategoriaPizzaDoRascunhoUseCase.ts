import type { PizzaCategoriaDraft } from '@/src/application/dto/pizza/pizzaDraftTypes'
import { buildCreateCompletoPayload } from '@/src/application/mappers/pizza/buildCreateCompletoPayload'
import { rascunhoCategoriaPizzaDoDraft } from '@/src/application/mappers/pizza/rascunhoCategoriaPizzaDoDraft'
import type { IPizzaCadastroGateway } from '@/src/application/ports/IPizzaCadastroGateway'
import { CategoriaPizza } from '@/src/domain/entities/pizza/CategoriaPizza'
import type { CategoriaPizzaCompletoResponse } from '@/src/shared/types/pizza'

export class CriarCategoriaPizzaDoRascunhoUseCase {
  constructor(private readonly pizzaGateway: IPizzaCadastroGateway) {}

  async execute(input: {
    token: string
    draft: PizzaCategoriaDraft
    menuId?: string
  }): Promise<CategoriaPizzaCompletoResponse> {
    CategoriaPizza.validarRascunho(rascunhoCategoriaPizzaDoDraft(input.draft))
    const payload = buildCreateCompletoPayload(input.draft, { menuId: input.menuId })
    return this.pizzaGateway.criarCategoriaCompleto(input.token, payload)
  }
}
