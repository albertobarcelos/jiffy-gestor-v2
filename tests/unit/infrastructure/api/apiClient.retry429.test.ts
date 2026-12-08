import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClient, ApiError } from '@/src/infrastructure/api/apiClient'
import { HTTP_RETRY_429_MAX } from '@/src/infrastructure/api/httpRateLimiter'

vi.mock('@/src/infrastructure/api/headersProxyJiffy', () => ({
  aplicarHeadersProxyJiffyNoServidor: vi.fn().mockResolvedValue(undefined),
}))

function resposta(status: number, body?: string, headers?: Record<string, string>): Response {
  return new Response(body ?? null, { status, headers })
}

describe('ApiClient retry HTTP 429', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('repete GET omitido e HEAD com backoff e para no sucesso', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const mockFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(resposta(429))
      .mockResolvedValueOnce(resposta(200, JSON.stringify({ ok: true })))

    const client = new ApiClient('https://api.test')
    const pending = client.request<{ ok: boolean }>('/itens')

    await vi.advanceTimersByTimeAsync(999)
    expect(mockFetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)

    await expect(pending).resolves.toEqual({ data: { ok: true }, status: 200 })
    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(mockFetch.mock.calls[0]?.[1]?.method).toBeUndefined()
  })

  it('repete HEAD respeitando Retry-After em vez do backoff', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const mockFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(resposta(429, undefined, { 'Retry-After': '2' }))
      .mockResolvedValueOnce(resposta(200, ''))

    const client = new ApiClient('https://api.test')
    const pending = client.request('/itens', { method: 'HEAD' })

    await vi.advanceTimersByTimeAsync(1_999)
    expect(mockFetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)

    await expect(pending).resolves.toMatchObject({ status: 200 })
    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(mockFetch.mock.calls[0]?.[1]?.method).toBe('HEAD')
  })

  it('inclui jitter no backoff do GET', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const mockFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(resposta(429))
      .mockResolvedValueOnce(resposta(200, JSON.stringify({ ok: true })))

    const client = new ApiClient('https://api.test')
    const pending = client.request('/itens', { method: 'get' })

    await vi.advanceTimersByTimeAsync(1_124)
    expect(mockFetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    await expect(pending).resolves.toMatchObject({ status: 200 })
    expect(mockFetch).toHaveBeenCalledTimes(2)
  })

  it('não repete POST, PUT, PATCH nem DELETE', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(429, '{"message":"limite"}'))
    const client = new ApiClient('https://api.test')

    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      mockFetch.mockClear()
      await expect(client.request('/itens', { method, body: '{}' })).rejects.toMatchObject({
        name: 'ApiError',
        status: 429,
      })
      expect(mockFetch).toHaveBeenCalledTimes(1)
    }
  })

  it('desiste depois de 3 tentativas extras e devolve o 429', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(429, '{"message":"limite"}'))
    const client = new ApiClient('https://api.test')
    const pending = client.request('/itens', { method: 'GET' })
    const assertion = expect(pending).rejects.toBeInstanceOf(ApiError)

    await vi.advanceTimersByTimeAsync(1_000 + 2_000 + 4_000)
    await assertion
    expect(mockFetch).toHaveBeenCalledTimes(1 + HTTP_RETRY_429_MAX)
  })

  it('não faz nova tentativa quando o signal aborta durante a espera', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(429))
    const ac = new AbortController()
    const client = new ApiClient('https://api.test')
    const pending = client.request('/itens', { signal: ac.signal })
    const assertion = expect(pending).rejects.toMatchObject({ name: 'AbortError' })

    await vi.advanceTimersByTimeAsync(0)
    expect(mockFetch).toHaveBeenCalledTimes(1)
    ac.abort()
    await assertion
    await vi.advanceTimersByTimeAsync(10_000)
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('não chama o backend se o signal já está abortado', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch')
    const ac = new AbortController()
    ac.abort()
    const client = new ApiClient('https://api.test')

    await expect(client.request('/itens', { signal: ac.signal })).rejects.toMatchObject({
      name: 'AbortError',
    })
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('não repete erro que não é 429', async () => {
    const mockFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(resposta(500, JSON.stringify({ message: 'falha' })))
    const client = new ApiClient('https://api.test')

    await expect(client.request('/itens')).rejects.toMatchObject({ status: 500 })
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })
})
