import { describe, expect, it, vi } from 'vitest'
import type { IPreferenciasTerminalGateway } from '@/src/application/ports/IPreferenciasTerminalGateway'
import { ObterPreferenciasTerminalUseCase } from '@/src/application/use-cases/terminais/ObterPreferenciasTerminalUseCase'
import { SalvarPreferenciasTerminalUseCase } from '@/src/application/use-cases/terminais/SalvarPreferenciasTerminalUseCase'

function gatewayFake(
  overrides: Partial<IPreferenciasTerminalGateway> = {}
): IPreferenciasTerminalGateway {
  return {
    salvar: vi.fn(async () => undefined),
    obter: vi.fn(async () => ({})),
    ...overrides,
  }
}

describe('SalvarPreferenciasTerminalUseCase', () => {
  it('encaminha os fields vigentes sem campos deprecados', async () => {
    const gateway = gatewayFake()
    await new SalvarPreferenciasTerminalUseCase(gateway).execute('token', {
      terminalId: ' t1 ',
      fields: {
        modoImpressaoFinalizacao: 'imprimir',
        finalizaUltimoTef: true,
        modoImpressaoFechamentoStone: 'texto',
      },
    })
    expect(gateway.salvar).toHaveBeenCalledWith('token', 't1', {
      modoImpressaoFinalizacao: 'imprimir',
      finalizaUltimoTef: true,
      modoImpressaoFechamentoStone: 'texto',
    })
  })

  it('recusa terminal sem id', async () => {
    const gateway = gatewayFake()
    await expect(
      new SalvarPreferenciasTerminalUseCase(gateway).execute('token', {
        terminalId: '  ',
        fields: { finalizaUltimoTef: true },
      })
    ).rejects.toThrow('ID do terminal é obrigatório')
    expect(gateway.salvar).not.toHaveBeenCalled()
  })
})

describe('ObterPreferenciasTerminalUseCase', () => {
  it('busca pelo id do terminal', async () => {
    const gateway = gatewayFake({
      obter: vi.fn(async () => ({ modoImpressaoFinalizacao: 'perguntar' })),
    })
    const raw = await new ObterPreferenciasTerminalUseCase(gateway).execute('token', ' t9 ')
    expect(raw).toEqual({ modoImpressaoFinalizacao: 'perguntar' })
    expect(gateway.obter).toHaveBeenCalledWith('token', 't9')
  })
})
