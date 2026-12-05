import { describe, expect, it, vi } from 'vitest'
import type { PaginaEntregadoresCadastro } from '@/src/application/dto/delivery/EntregadorCadastroDTO'
import type { IEntregadorCadastroGateway } from '@/src/application/ports/IEntregadorCadastroGateway'
import { HTTP_CONCORRENCIA_PADRAO } from '@/src/application/shared/executarComLimite'
import { ListarEntregadoresCadastroUseCase } from '@/src/application/use-cases/delivery/ListarEntregadoresCadastroUseCase'
import { AlterarStatusEntregadorCadastroUseCase } from '@/src/application/use-cases/delivery/AlterarStatusEntregadorCadastroUseCase'

function pagina(partial: Partial<PaginaEntregadoresCadastro>): PaginaEntregadoresCadastro {
  return {
    items: [],
    count: 0,
    limit: 100,
    hasNext: false,
    ...partial,
  }
}

function gatewayFake(
  overrides: Partial<IEntregadorCadastroGateway> = {}
): IEntregadorCadastroGateway {
  return {
    listarPagina: vi.fn(async () => pagina({})),
    atualizar: vi.fn(async () => undefined),
    excluir: vi.fn(async () => undefined),
    ...overrides,
  }
}

describe('ListarEntregadoresCadastroUseCase', () => {
  it('em Todos busca ativos e inativos em paralelo', async () => {
    const gateway = gatewayFake({
      listarPagina: vi.fn(async (_token, params) =>
        pagina({
          count: 1,
          items: [
            {
              id: params.ativo ? 'a' : 'i',
              nome: params.ativo ? 'Ativo' : 'Inativo',
              telefone: null,
              ativo: Boolean(params.ativo),
            },
          ],
        })
      ),
    })

    const resultado = await new ListarEntregadoresCadastroUseCase(gateway).execute('token', {
      status: 'Todos',
    })

    expect(gateway.listarPagina).toHaveBeenCalledTimes(2)
    expect(gateway.listarPagina).toHaveBeenCalledWith(
      'token',
      expect.objectContaining({ ativo: true, offset: 0 })
    )
    expect(gateway.listarPagina).toHaveBeenCalledWith(
      'token',
      expect.objectContaining({ ativo: false, offset: 0 })
    )
    expect(resultado.total).toBe(2)
    expect(resultado.items.map(item => item.id)).toEqual(['a', 'i'])
  })

  it('pagina o restante com teto de 4', async () => {
    let emVoo = 0
    let pico = 0
    const gateway = gatewayFake({
      listarPagina: vi.fn(async (_token, params) => {
        emVoo += 1
        pico = Math.max(pico, emVoo)
        await Promise.resolve()
        emVoo -= 1
        if (params.offset === 0) {
          return pagina({
            count: 450,
            hasNext: true,
            items: [{ id: 'p0', nome: 'Primeiro', telefone: null, ativo: true }],
          })
        }
        return pagina({
          count: 450,
          hasNext: params.offset < 400,
          items: [{ id: `p${params.offset}`, nome: 'Resto', telefone: null, ativo: true }],
        })
      }),
    })

    const resultado = await new ListarEntregadoresCadastroUseCase(gateway).execute('token', {
      status: 'Ativo',
    })

    expect(pico).toBe(HTTP_CONCORRENCIA_PADRAO)
    expect(gateway.listarPagina).toHaveBeenCalledTimes(5)
    expect(resultado.items).toHaveLength(5)
    expect(resultado.total).toBe(450)
  })
})

describe('AlterarStatusEntregadorCadastroUseCase', () => {
  it('envia só { ativo } no PATCH', async () => {
    const gateway = gatewayFake()
    await new AlterarStatusEntregadorCadastroUseCase(gateway).execute('token', {
      id: 'e1',
      ativo: false,
    })
    expect(gateway.atualizar).toHaveBeenCalledWith('token', 'e1', { ativo: false })
  })
})
