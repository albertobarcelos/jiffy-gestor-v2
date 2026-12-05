import { describe, expect, it, vi } from 'vitest'
import type { AreaCoberturaCriacao } from '@/src/application/cobertura/montarSalvarCoberturaAreas'
import { isSalvarCoberturaAreasParcial } from '@/src/application/errors/SalvarCoberturaAreasParcialError'
import type { IAreaEntregaGateway } from '@/src/application/ports/IAreaEntregaGateway'
import type { AreaEntregaDTO } from '@/src/application/dto/delivery/CoberturaEntregaDTO'
import {
  COBERTURA_PATCH_CONCORRENCIA,
  SalvarCoberturaAreasUseCase,
} from '@/src/application/use-cases/cobertura/SalvarCoberturaAreasUseCase'

const areaFake: AreaEntregaDTO = {
  id: 'nova',
  nome: 'Norte',
  area: { type: 'Polygon', coordinates: [[[-46, -23], [-46, -22], [-45, -22], [-46, -23]]] },
  valorTaxa: 8,
  tempoEntregaInMinutes: 45,
  ativo: true,
  dataCriacao: '2026-01-01T00:00:00.000Z',
  dataAtualizacao: '2026-01-01T00:00:00.000Z',
}

const criacao: AreaCoberturaCriacao = {
  id: 'r1',
  nome: 'Norte',
  valorTaxa: 8,
  tempoEntregaInMinutes: 45,
  ativo: true,
  area: areaFake.area,
}

function gatewayFake(overrides: Partial<IAreaEntregaGateway> = {}): IAreaEntregaGateway {
  return {
    criar: vi.fn(async () => areaFake),
    atualizar: vi.fn(async () => ({ ok: true })),
    ...overrides,
  }
}

describe('SalvarCoberturaAreasUseCase', () => {
  it('cria em série e faz PATCH com teto de 4', async () => {
    let criaEmVoo = 0
    let criaPico = 0
    let patchEmVoo = 0
    let patchPico = 0

    const gateway = gatewayFake({
      criar: vi.fn(async () => {
        criaEmVoo += 1
        criaPico = Math.max(criaPico, criaEmVoo)
        await Promise.resolve()
        criaEmVoo -= 1
        return areaFake
      }),
      atualizar: vi.fn(async () => {
        patchEmVoo += 1
        patchPico = Math.max(patchPico, patchEmVoo)
        await Promise.resolve()
        patchEmVoo -= 1
        return { ok: true }
      }),
    })

    const useCase = new SalvarCoberturaAreasUseCase(gateway)
    const resultado = await useCase.execute('token', {
      criacoes: [criacao, { ...criacao, id: 'r2' }],
      patches: Array.from({ length: 8 }, (_, index) => ({
        id: `a${index}`,
        input: { valorTaxa: index },
      })),
    })

    expect(criaPico).toBe(1)
    expect(patchPico).toBe(COBERTURA_PATCH_CONCORRENCIA)
    expect(resultado).toEqual({
      criadasIds: ['r1', 'r2'],
      patchesOk: 8,
      patchesTotal: 8,
    })
  })

  it('guarda ids já criados quando um POST seguinte falha', async () => {
    const gateway = gatewayFake({
      criar: vi
        .fn()
        .mockResolvedValueOnce(areaFake)
        .mockRejectedValueOnce(new Error('Área sobrepõe outra')),
    })
    const useCase = new SalvarCoberturaAreasUseCase(gateway)

    try {
      await useCase.execute('token', {
        criacoes: [criacao, { ...criacao, id: 'r2' }],
        patches: [{ id: 'a1', input: { valorTaxa: 9 } }],
      })
      expect.unreachable('deveria falhar na segunda criação')
    } catch (error) {
      expect(isSalvarCoberturaAreasParcial(error)).toBe(true)
      if (!isSalvarCoberturaAreasParcial(error)) return
      expect(error.criadasIds).toEqual(['r1'])
      expect(error.patchesTotal).toBe(1)
      expect(error.message).toMatch(/sobrepõe/)
    }
    expect(gateway.atualizar).not.toHaveBeenCalled()
  })
})
