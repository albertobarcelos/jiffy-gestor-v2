import { describe, expect, it, vi } from 'vitest'
import type { IVendaDetalheReadRepository } from '@/src/domain/repositories/IVendaDetalheReadRepository'
import { CarregarPainelDetalheVendaUseCase } from '@/src/application/use-cases/vendas/CarregarPainelDetalheVendaUseCase'

function repoFake(
  overrides: Partial<IVendaDetalheReadRepository> = {}
): IVendaDetalheReadRepository {
  return {
    loadVenda: vi.fn(async () => ({})),
    fetchCliente: vi.fn(async () => null),
    fetchUsuarioPdv: vi.fn(async () => null),
    fetchUsuarioGestor: vi.fn(async () => null),
    fetchMeioPagamento: vi.fn(async () => null),
    fetchClienteDeliveryByTelefone: vi.fn(async () => null),
    fetchTerminalDetalhes: vi.fn(async () => null),
    fetchEmpresa: vi.fn(async () => null),
    ...overrides,
  }
}

const vendaBase = {
  id: 'v1',
  numeroVenda: 1,
  codigoVenda: 'A',
  terminalId: 't1',
  codigoTerminal: '01',
  dataCriacao: '2026-01-01T10:00:00.000Z',
  produtosLancados: [],
  pagamentos: [],
}

describe('CarregarPainelDetalheVendaUseCase', () => {
  it('não busca usuário quando o nome já veio no payload', async () => {
    const repo = repoFake({
      loadVenda: vi.fn(async () => ({
        ...vendaBase,
        abertoPorId: 'u1',
        abertoPor: { id: 'u1', nome: 'Ana' },
      })),
    })

    const result = await new CarregarPainelDetalheVendaUseCase(repo).execute({
      vendaId: 'v1',
      token: 't',
      tabelaOrigem: 'venda',
    })

    expect(result.nomesUsuarios.u1).toBe('Ana')
    expect(repo.fetchUsuarioPdv).not.toHaveBeenCalled()
    expect(repo.fetchUsuarioGestor).not.toHaveBeenCalled()
  })

  it('busca o usuário só quando o payload não traz o nome', async () => {
    const repo = repoFake({
      loadVenda: vi.fn(async () => ({
        ...vendaBase,
        abertoPorId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
      })),
      fetchUsuarioPdv: vi.fn(async () => ({ nome: 'Bruno' })),
    })

    const result = await new CarregarPainelDetalheVendaUseCase(repo).execute({
      vendaId: 'v1',
      token: 't',
      tabelaOrigem: 'venda',
    })

    expect(result.nomesUsuarios['aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee']).toBe('Bruno')
    expect(repo.fetchUsuarioPdv).toHaveBeenCalledTimes(1)
  })
})
