import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clientIpFromRequest,
  headersEncaminharIpCliente,
} from '@/src/infrastructure/bff/clientIpFromRequest'

function req(headers: Record<string, string>, ip?: string): Request & { ip?: string | null } {
  const request = new Request('https://cardapio.jiffy.run/api/public/delivery/cotacao', {
    headers,
  }) as Request & { ip?: string | null }
  if (ip !== undefined) request.ip = ip
  return request
}

describe('clientIpFromRequest', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('usa o primeiro IP de X-Forwarded-For (cliente na Vercel)', () => {
    expect(
      clientIpFromRequest(req({ 'x-forwarded-for': '201.17.8.4, 172.16.0.2' }))
    ).toBe('201.17.8.4')
  })

  it('prefere request.ip da Vercel', () => {
    expect(clientIpFromRequest(req({ 'x-forwarded-for': '10.0.0.1' }, '201.17.8.4'))).toBe(
      '201.17.8.4'
    )
  })

  it('cai em X-Real-IP se nao houver Forwarded', () => {
    expect(clientIpFromRequest(req({ 'x-real-ip': '189.1.2.3' }))).toBe('189.1.2.3')
  })

  it('sem header devolve null', () => {
    expect(clientIpFromRequest(req({}))).toBeNull()
  })

  it('monta headers para o backend incluindo proxy key', () => {
    vi.stubEnv('JIFFY_PROXY_KEY', 'chave-proxy')
    expect(
      headersEncaminharIpCliente(req({ 'x-forwarded-for': '201.17.8.4, 10.0.0.1' }))
    ).toEqual({
      'x-proxy-key': 'chave-proxy',
      'x-client-ip': '201.17.8.4',
      'x-forwarded-for': '201.17.8.4',
      'x-real-ip': '201.17.8.4',
    })
  })
})
