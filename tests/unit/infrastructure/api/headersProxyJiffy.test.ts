import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  aplicarHeadersProxyJiffy,
  clientIpFromRequest,
  headersInitProxyJiffy,
  isIpValido,
} from '@/src/infrastructure/api/headersProxyJiffy'

function req(headers: Record<string, string>, ip?: string): Request & { ip?: string | null } {
  const request = new Request('https://gestor.jiffy.run/api/produtos', { headers }) as Request & {
    ip?: string | null
  }
  if (ip !== undefined) request.ip = ip
  return request
}

describe('headersProxyJiffy', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('usa request.ip da Vercel quando válido', () => {
    expect(clientIpFromRequest(req({ 'x-forwarded-for': '10.0.0.1' }, '201.17.8.4'))).toBe(
      '201.17.8.4'
    )
  })

  it('usa o primeiro hop de x-forwarded-for', () => {
    expect(clientIpFromRequest(req({ 'x-forwarded-for': '201.17.8.4, 172.16.0.2' }))).toBe(
      '201.17.8.4'
    )
  })

  it('ignora valor que não é IP', () => {
    expect(clientIpFromRequest(req({ 'x-forwarded-for': 'unknown' }))).toBeNull()
    expect(isIpValido('not-an-ip')).toBe(false)
  })

  it('manda X-Proxy-Key e X-Client-IP sem apagar Authorization', () => {
    vi.stubEnv('JIFFY_PROXY_KEY', 'chave-proxy')
    const headers = headersInitProxyJiffy(req({ 'x-forwarded-for': '189.1.2.3' }), {
      Authorization: 'Bearer user-token',
    })
    expect(headers.get('Authorization')).toBe('Bearer user-token')
    expect(headers.get('X-Proxy-Key')).toBe('chave-proxy')
    expect(headers.get('X-Client-IP')).toBe('189.1.2.3')
  })

  it('não manda X-Client-IP se o IP for inválido', () => {
    vi.stubEnv('JIFFY_PROXY_KEY', 'chave-proxy')
    const headers = new Headers()
    aplicarHeadersProxyJiffy(headers, req({ 'x-forwarded-for': 'unknown' }))
    expect(headers.get('X-Proxy-Key')).toBe('chave-proxy')
    expect(headers.get('X-Client-IP')).toBeNull()
  })
})
