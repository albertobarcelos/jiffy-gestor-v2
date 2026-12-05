import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/src/infrastructure/api/apiClient'
import {
  filtrarEmpresasComDeliveryConfigurado,
  limparCacheProbeEmpresaDelivery,
  probeEmpresaDeliveryConfigurada,
  type ClienteProbeEmpresa,
} from '@/src/infrastructure/api/probeEmpresaDeliveryConfigurada'

function cliente(
  impl: ClienteProbeEmpresa['request']
): ClienteProbeEmpresa {
  return { request: impl }
}

describe('probeEmpresaDeliveryConfigurada', () => {
  beforeEach(() => {
    limparCacheProbeEmpresaDelivery()
  })

  it('não pede escolher-empresa se o token já é daquela loja', async () => {
    const payload = Buffer.from(JSON.stringify({ empresaId: 'emp-atual' })).toString('base64url')
    const token = `eyJhbGciOiJub25lIn0.${payload}.x`
    const request = vi.fn(async (endpoint: string) => {
      if (endpoint.includes('escolher-empresa')) {
        throw new Error('não deveria mintar')
      }
      return { data: { id: 'del-1' }, status: 200 }
    })
    await expect(
      probeEmpresaDeliveryConfigurada(cliente(request), token, 'emp-atual')
    ).resolves.toBe(true)
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('considera configurada quando delivery/me responde 200', async () => {
    const request = vi.fn(async (endpoint: string) => {
      if (endpoint.includes('escolher-empresa')) {
        return { data: { accessToken: 'acc-1' }, status: 200 }
      }
      return { data: { id: 'del-1' }, status: 200 }
    })
    await expect(
      probeEmpresaDeliveryConfigurada(cliente(request), 'id-token', 'emp-1')
    ).resolves.toBe(true)
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('considera sem delivery quando delivery/me responde 404', async () => {
    const request = vi.fn(async (endpoint: string) => {
      if (endpoint.includes('escolher-empresa')) {
        return { data: { accessToken: 'acc-1' }, status: 200 }
      }
      throw new ApiError('Empresa delivery', 404)
    })
    await expect(
      probeEmpresaDeliveryConfigurada(cliente(request), 'id-token', 'emp-2')
    ).resolves.toBe(false)
  })

  it('esconde a loja se escolher-empresa recusar acesso', async () => {
    const request = vi.fn(async () => {
      throw new ApiError('Sem acesso', 403)
    })
    await expect(
      probeEmpresaDeliveryConfigurada(cliente(request), 'id-token', 'emp-3')
    ).resolves.toBe(false)
  })

  it('não esconde a loja em falha 5xx', async () => {
    const request = vi.fn(async () => {
      throw new ApiError('Indisponível', 503)
    })
    await expect(
      probeEmpresaDeliveryConfigurada(cliente(request), 'id-token', 'emp-4')
    ).resolves.toBe(true)
  })

  it('filtra a lista mantendo só lojas com delivery', async () => {
    const request = vi.fn(async (endpoint: string, options?: RequestInit) => {
      if (endpoint.includes('escolher-empresa')) {
        const body = JSON.parse(String(options?.body ?? '{}')) as { empresaId?: string }
        return { data: { accessToken: `acc-${body.empresaId}` }, status: 200 }
      }
      const auth = String(
        (options?.headers as Record<string, string> | undefined)?.Authorization ?? ''
      )
      if (auth.includes('acc-com')) return { data: {}, status: 200 }
      throw new ApiError('Empresa delivery', 404)
    })
    const filtradas = await filtrarEmpresasComDeliveryConfigurado(
      cliente(request),
      'id-token',
      [
        { id: 'com' },
        { id: 'sem' },
        { id: 'com-2' },
      ]
    )
    expect(filtradas.map(e => e.id)).toEqual(['com', 'com-2'])
  })
})
