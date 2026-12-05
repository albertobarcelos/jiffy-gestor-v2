import { describe, expect, it, vi } from 'vitest'
import { createCategoriaPizzaCompletoSchema } from '@/src/application/dto/pizza/PizzaInputSchemas'
import { createDefaultPizzaCategoriaDraft } from '@/src/application/dto/pizza/pizzaDraftDefaults'
import { PizzaCadastroInvalidoError } from '@/src/domain/pizza/PizzaCadastroInvalidoError'
import { CriarCategoriaPizzaDoRascunhoUseCase } from '@/src/application/use-cases/pizza/CriarCategoriaPizzaDoRascunhoUseCase'
import type { IPizzaCadastroGateway } from '@/src/application/ports/IPizzaCadastroGateway'

function createGatewayMock(
  partial: Partial<IPizzaCadastroGateway> = {}
): IPizzaCadastroGateway {
  return {
    criarCategoriaCompleto: vi.fn().mockResolvedValue({ categoria: { id: 'cat-1' }, tamanhos: [] }),
    ...partial,
  } as IPizzaCadastroGateway
}

describe('CriarCategoriaPizzaDoRascunhoUseCase', () => {
  it('nao chama o gateway quando o rascunho nao tem tamanho ativo', async () => {
    const gateway = createGatewayMock()
    const useCase = new CriarCategoriaPizzaDoRascunhoUseCase(gateway)
    const draft = createDefaultPizzaCategoriaDraft('PIZZAS')
    draft.tamanhos = draft.tamanhos.map(tamanho => ({ ...tamanho, ativo: false }))

    await expect(useCase.execute({ token: 't', draft })).rejects.toThrow(PizzaCadastroInvalidoError)
    expect(gateway.criarCategoriaCompleto).not.toHaveBeenCalled()
  })

  it('nao chama o gateway quando o sabor nao tem preco', async () => {
    const gateway = createGatewayMock()
    const useCase = new CriarCategoriaPizzaDoRascunhoUseCase(gateway)
    const draft = createDefaultPizzaCategoriaDraft('PIZZAS')
    draft.sabores = [
      {
        localId: 's1',
        nome: 'CALABRESA',
        descricao: '',
        ativo: true,
        precosPorTamanhoLocalId: {},
      },
    ]

    await expect(useCase.execute({ token: 't', draft })).rejects.toThrow(PizzaCadastroInvalidoError)
    expect(gateway.criarCategoriaCompleto).not.toHaveBeenCalled()
  })

  it('envia impressoras, massas, bordas e adicionais no create completo', async () => {
    const criarCategoriaCompleto = vi.fn().mockResolvedValue({
      categoria: { id: 'cat-1' },
      tamanhos: [],
    })
    const gateway = createGatewayMock({ criarCategoriaCompleto })
    const useCase = new CriarCategoriaPizzaDoRascunhoUseCase(gateway)
    const draft = createDefaultPizzaCategoriaDraft('PIZZAS TRADICIONAIS')
    draft.impressorasIds = ['imp-1']
    draft.adicionais = [
      {
        localId: 'a1',
        complementoId: 'comp-1',
        ativo: true,
        precosPorTamanhoLocalId: {
          [draft.tamanhos[0]!.localId]: { enabled: true, valor: 4 },
        },
      },
    ]

    await useCase.execute({ token: 't', draft, menuId: 'menu-1' })

    expect(criarCategoriaCompleto).toHaveBeenCalledTimes(1)
    const payload = criarCategoriaCompleto.mock.calls[0]?.[1]
    expect(payload.impressorasIds).toEqual(['imp-1'])
    expect(payload.gruposMassas?.[0]?.massas?.[0]?.nome).toBe('TRADICIONAL')
    expect(payload.gruposBordas?.[0]?.bordas?.[0]?.nome).toBe('TRADICIONAL')
    expect(payload.complementos).toEqual([
      expect.objectContaining({
        complementoId: 'comp-1',
        precos: [expect.objectContaining({ valor: 4 })],
      }),
    ])
    expect(payload.config?.menuId).toBe('menu-1')
    expect(createCategoriaPizzaCompletoSchema.safeParse(payload).success).toBe(true)
  })
})
