import { describe, expect, it, vi } from 'vitest'
import type { IVinculoGrupoComplementoProdutoGateway } from '@/src/application/ports/IVinculoGrupoComplementoProdutoGateway'
import { PersistirVinculosGruposComplementoProdutoUseCase } from '@/src/application/use-cases/produtos/PersistirVinculosGruposComplementoProdutoUseCase'

function gatewayFake(
  overrides: Partial<IVinculoGrupoComplementoProdutoGateway> = {}
): IVinculoGrupoComplementoProdutoGateway {
  return {
    atualizarNoMenu: vi.fn(async () => undefined),
    atualizarNoCadastro: vi.fn(async () => undefined),
    removerDoCadastro: vi.fn(async () => undefined),
    ...overrides,
  }
}

describe('PersistirVinculosGruposComplementoProdutoUseCase', () => {
  it('grava o snapshot do menu e espelha o cadastro se for o menu principal', async () => {
    const gateway = gatewayFake()
    const listarMenus = {
      execute: vi.fn(async () => ({
        items: [{ id: 'menu-principal', tipo: 'principal' }],
        count: 1,
      })),
    }
    const propagarCadastro = {
      aplicarAlteracaoProdutoNosDestinos: vi.fn(async () => undefined),
    }
    const useCase = new PersistirVinculosGruposComplementoProdutoUseCase(
      gateway,
      listarMenus,
      propagarCadastro
    )

    const resultado = await useCase.execute({
      token: ' tok ',
      produtoId: ' prod-1 ',
      menuId: ' menu-principal ',
      gruposComplementosIds: [' g1 ', 'g1', 'g2'],
    })

    expect(gateway.atualizarNoMenu).toHaveBeenCalledWith({
      token: 'tok',
      menuId: 'menu-principal',
      produtoId: 'prod-1',
      gruposComplementosIds: ['g1', 'g2'],
    })
    expect(propagarCadastro.aplicarAlteracaoProdutoNosDestinos).toHaveBeenCalledWith({
      produtoId: 'prod-1',
      token: 'tok',
      snapshot: { gruposComplementosIds: ['g1', 'g2'] },
      aplicarNoCadastroBase: true,
      menuIds: [],
    })
    expect(resultado).toEqual({ espelhouCadastro: true })
  })

  it('não espelha o cadastro em cardápio secundário', async () => {
    const gateway = gatewayFake()
    const propagarCadastro = {
      aplicarAlteracaoProdutoNosDestinos: vi.fn(async () => undefined),
    }
    const useCase = new PersistirVinculosGruposComplementoProdutoUseCase(
      gateway,
      {
        execute: vi.fn(async () => ({
          items: [
            { id: 'menu-principal', tipo: 'principal' },
            { id: 'menu-delivery', tipo: 'custom' },
          ],
          count: 2,
        })),
      },
      propagarCadastro
    )

    const resultado = await useCase.execute({
      token: 'tok',
      produtoId: 'prod-1',
      menuId: 'menu-delivery',
      gruposComplementosIds: ['g1'],
    })

    expect(gateway.atualizarNoMenu).toHaveBeenCalled()
    expect(propagarCadastro.aplicarAlteracaoProdutoNosDestinos).not.toHaveBeenCalled()
    expect(resultado).toEqual({ espelhouCadastro: false })
  })

  it('no cadastro, PATCH com a lista quando ainda há vínculos', async () => {
    const gateway = gatewayFake()
    const useCase = new PersistirVinculosGruposComplementoProdutoUseCase(
      gateway,
      { execute: vi.fn() },
      { aplicarAlteracaoProdutoNosDestinos: vi.fn() }
    )

    await useCase.execute({
      token: 'tok',
      produtoId: 'prod-1',
      gruposComplementosIds: ['g2'],
      idsAnteriores: ['g1', 'g2'],
    })

    expect(gateway.atualizarNoCadastro).toHaveBeenCalledWith({
      token: 'tok',
      produtoId: 'prod-1',
      gruposComplementosIds: ['g2'],
    })
    expect(gateway.removerDoCadastro).not.toHaveBeenCalled()
    expect(gateway.atualizarNoMenu).not.toHaveBeenCalled()
  })

  it('no cadastro, desvincula com DELETE quando a lista fica vazia', async () => {
    const gateway = gatewayFake()
    const useCase = new PersistirVinculosGruposComplementoProdutoUseCase(
      gateway,
      { execute: vi.fn() },
      { aplicarAlteracaoProdutoNosDestinos: vi.fn() }
    )

    await useCase.execute({
      token: 'tok',
      produtoId: 'prod-1',
      gruposComplementosIds: [],
      idsAnteriores: ['g1', 'g2'],
    })

    expect(gateway.atualizarNoCadastro).not.toHaveBeenCalled()
    expect(gateway.removerDoCadastro).toHaveBeenCalledTimes(2)
    expect(gateway.removerDoCadastro).toHaveBeenCalledWith({
      token: 'tok',
      produtoId: 'prod-1',
      grupoComplementoId: 'g1',
    })
    expect(gateway.removerDoCadastro).toHaveBeenCalledWith({
      token: 'tok',
      produtoId: 'prod-1',
      grupoComplementoId: 'g2',
    })
  })

  it('falha se algum DELETE do cadastro falhar', async () => {
    const gateway = gatewayFake({
      removerDoCadastro: vi.fn(async ({ grupoComplementoId }) => {
        if (grupoComplementoId === 'g2') throw new Error('boom')
      }),
    })
    const useCase = new PersistirVinculosGruposComplementoProdutoUseCase(
      gateway,
      { execute: vi.fn() },
      { aplicarAlteracaoProdutoNosDestinos: vi.fn() }
    )

    await expect(
      useCase.execute({
        token: 'tok',
        produtoId: 'prod-1',
        gruposComplementosIds: [],
        idsAnteriores: ['g1', 'g2'],
      })
    ).rejects.toThrow('Erro ao remover grupos de complementos')
  })
})
