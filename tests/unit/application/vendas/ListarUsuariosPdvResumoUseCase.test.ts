import { describe, expect, it, vi } from 'vitest'
import type { IUsuariosPdvResumoGateway } from '@/src/application/ports/IUsuariosPdvResumoGateway'
import { ListarUsuariosPdvResumoUseCase } from '@/src/application/use-cases/vendas/ListarUsuariosPdvResumoUseCase'

describe('ListarUsuariosPdvResumoUseCase', () => {
  it('para quando a página não tem próxima', async () => {
    const gateway: IUsuariosPdvResumoGateway = {
      listarPagina: vi.fn(async () => ({
        items: [{ id: 'u1', nome: 'Ana' }],
        hasNext: false,
      })),
    }
    const items = await new ListarUsuariosPdvResumoUseCase(gateway).execute('token')
    expect(items).toEqual([{ id: 'u1', nome: 'Ana' }])
    expect(gateway.listarPagina).toHaveBeenCalledTimes(1)
  })

  it('não passa de 10 páginas mesmo com hasNext preso', async () => {
    const gateway: IUsuariosPdvResumoGateway = {
      listarPagina: vi.fn(async () => ({
        items: [{ id: 'u', nome: 'X' }],
        hasNext: true,
      })),
    }
    await new ListarUsuariosPdvResumoUseCase(gateway).execute('token')
    expect(gateway.listarPagina).toHaveBeenCalledTimes(10)
  })
})
