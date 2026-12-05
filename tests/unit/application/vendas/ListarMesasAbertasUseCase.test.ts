import { describe, expect, it, vi } from 'vitest'
import type { IMesasAbertasReadRepository } from '@/src/domain/repositories/IMesasAbertasReadRepository'
import type { MesaAbertaSummary, MesasAbertasApiPage } from '@/src/domain/types/mesasAbertas'
import { ListarMesasAbertasUseCase } from '@/src/application/use-cases/vendas/ListarMesasAbertasUseCase'

function mesa(partial: Partial<MesaAbertaSummary>): MesaAbertaSummary {
  return {
    id: 'm1',
    numeroVenda: 1,
    codigoVenda: 'A',
    valorFinal: 10,
    tipoVenda: 'mesa',
    abertoPorId: 'u1',
    codigoTerminal: '01',
    terminalId: 't1',
    dataCriacao: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    ...partial,
  }
}

function repoFake(page: MesasAbertasApiPage): IMesasAbertasReadRepository {
  return {
    listarMesasAbertas: vi.fn(async () => page),
  }
}

describe('ListarMesasAbertasUseCase', () => {
  it('descarta mesa já finalizada ou cancelada', async () => {
    const agora = new Date().toISOString()
    const repo = repoFake({
      items: [
        mesa({ id: 'ok' }),
        mesa({ id: 'fim', dataFinalizacao: agora }),
        mesa({ id: 'canc', dataCancelamento: agora }),
      ],
      metricas: null,
      hasNext: false,
      page: 0,
    })

    const result = await new ListarMesasAbertasUseCase(repo).execute({
      token: 't',
      page: 0,
      pageSize: 100,
      apenasSemMovimentacao: false,
    })

    expect(result.items.map(i => i.id)).toEqual(['ok'])
  })

  it('limita pageSize ao teto da API', async () => {
    const listar = vi.fn(async (params: { limit: number }) => {
      expect(params.limit).toBe(100)
      return { items: [], metricas: null, hasNext: false, page: 0 }
    })
    await new ListarMesasAbertasUseCase({ listarMesasAbertas: listar }).execute({
      token: 't',
      page: 0,
      pageSize: 500,
      apenasSemMovimentacao: false,
    })
    expect(listar).toHaveBeenCalled()
  })
})
