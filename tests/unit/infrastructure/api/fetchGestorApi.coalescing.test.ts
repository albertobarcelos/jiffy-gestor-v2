import { afterEach, describe, expect, it, vi } from 'vitest'
import { configureGestorApiSession } from '@/src/infrastructure/api/gestorApiSession'
import { fetchGestorApi } from '@/src/infrastructure/api/fetchGestorApi'
import { reiniciarLimitadorHttpGlobal } from '@/src/infrastructure/api/httpRateLimiter'
import { fetchTenantRefreshAccessToken } from '@/src/shared/utils/fetchTenantRefreshAccessToken'

vi.mock('@/src/shared/utils/fetchTenantRefreshAccessToken', () => ({
  fetchTenantRefreshAccessToken: vi.fn(),
}))

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const AUTH = { Authorization: 'Bearer token-a' }

describe('fetchGestorApi coalescing de GET', () => {
  afterEach(() => {
    vi.useRealTimers()
    reiniciarLimitadorHttpGlobal()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    configureGestorApiSession({
      getAccessToken: () => null,
      syncAccessToken: () => false,
    })
  })

  it('compartilha um GET em voo e entrega response.clone() para cada chamador', async () => {
    let liberar: ((response: Response) => void) | undefined
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise(resolve => {
          liberar = resolve
        })
    )

    const primeira = fetchGestorApi('/api/produtos', { headers: AUTH })
    const segunda = fetchGestorApi('/api/produtos', { headers: AUTH })
    const terceira = fetchGestorApi('/api/produtos', { headers: { ...AUTH } })

    await vi.waitFor(() => {
      expect(liberar).toBeTypeOf('function')
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    liberar?.(jsonResponse({ id: 1 }))
    const respostas = await Promise.all([primeira, segunda, terceira])

    expect(respostas.map(resposta => resposta.status)).toEqual([200, 200, 200])
    const corpos = await Promise.all(respostas.map(resposta => resposta.json()))
    expect(corpos).toEqual([{ id: 1 }, { id: 1 }, { id: 1 }])
  })

  it('não junta GET com Authorization diferente nem POST', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => jsonResponse({ ok: true }))

    await Promise.all([
      fetchGestorApi('/api/produtos', { headers: { Authorization: 'Bearer a' } }),
      fetchGestorApi('/api/produtos', { headers: { Authorization: 'Bearer b' } }),
      fetchGestorApi('/api/produtos', {
        method: 'POST',
        headers: AUTH,
        body: '{}',
      }),
      fetchGestorApi('/api/produtos', {
        method: 'POST',
        headers: AUTH,
        body: '{}',
      }),
    ])

    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('remove o GET do mapa ao concluir e ao falhar', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse({ ok: true }))

    const falha1 = fetchGestorApi('/api/produtos', { headers: AUTH })
    const falha2 = fetchGestorApi('/api/produtos', { headers: AUTH })
    const [erroA, erroB] = await Promise.all([falha1, falha2])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(erroA.status).toBe(503)
    expect(erroB.status).toBe(503)
    expect(await erroA.json()).toEqual({ error: 'Falha de rede' })
    expect(await erroB.json()).toEqual({ error: 'Falha de rede' })

    const seguinte = await fetchGestorApi('/api/produtos', { headers: AUTH })
    expect(seguinte.status).toBe(200)
    expect(await seguinte.json()).toEqual({ ok: true })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('mantém o refresh de 401 e coalesce o retry', async () => {
    vi.stubGlobal('window', {
      location: { pathname: '/dashboard' },
      dispatchEvent: vi.fn(),
    })
    configureGestorApiSession({
      getAccessToken: () => 'token-antigo',
      syncAccessToken: () => true,
    })
    vi.mocked(fetchTenantRefreshAccessToken).mockResolvedValue('token-novo')

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ error: 'unauthorized' }, 401))
      .mockResolvedValueOnce(jsonResponse({ ok: true }))

    const [primeira, segunda] = await Promise.all([
      fetchGestorApi('/api/produtos', { headers: { Authorization: 'Bearer token-antigo' } }),
      fetchGestorApi('/api/produtos', { headers: { Authorization: 'Bearer token-antigo' } }),
    ])

    expect(primeira.status).toBe(200)
    expect(segunda.status).toBe(200)
    expect(await primeira.json()).toEqual({ ok: true })
    expect(await segunda.json()).toEqual({ ok: true })
    expect(fetchTenantRefreshAccessToken).toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(2)

    const retryHeaders = new Headers(fetchMock.mock.calls[1]?.[1]?.headers)
    expect(retryHeaders.get('authorization')).toBe('Bearer token-novo')
  })
})
