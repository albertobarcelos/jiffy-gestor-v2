import { describe, expect, it, vi } from 'vitest'
import type { IUsuariosPdvResumoGateway } from '@/src/application/ports/IUsuariosPdvResumoGateway'
import { ResolverNomesUsuariosPdvUseCase } from '@/src/application/use-cases/vendas/ResolverNomesUsuariosPdvUseCase'
import { abertoPorIdsPendentes } from '@/src/application/mappers/MesasAbertasMapper'

describe('ResolverNomesUsuariosPdvUseCase', () => {
  it('busca só ids únicos e mapeia o nome', async () => {
    const gateway: IUsuariosPdvResumoGateway = {
      obter: vi.fn(async (_token, id) => ({ id, nome: `Nome ${id}` })),
    }
    const nomes = await new ResolverNomesUsuariosPdvUseCase(gateway).execute('token', [
      'u1',
      'u1',
      ' u2 ',
      '',
    ])
    expect(nomes).toEqual({ u1: 'Nome u1', u2: 'Nome u2' })
    expect(gateway.obter).toHaveBeenCalledTimes(2)
  })

  it('não dispara GET sem ids', async () => {
    const gateway: IUsuariosPdvResumoGateway = { obter: vi.fn() }
    const nomes = await new ResolverNomesUsuariosPdvUseCase(gateway).execute('token', [])
    expect(nomes).toEqual({})
    expect(gateway.obter).not.toHaveBeenCalled()
  })
})

describe('abertoPorIdsPendentes', () => {
  it('omite ids já resolvidos e duplicados', () => {
    expect(
      abertoPorIdsPendentes(
        [
          { abertoPorId: 'u1' },
          { abertoPorId: 'u1' },
          { abertoPorId: 'u2' },
          { abertoPorId: 'u3' },
        ],
        { u2: 'Ana' }
      )
    ).toEqual(['u1', 'u3'])
  })
})
