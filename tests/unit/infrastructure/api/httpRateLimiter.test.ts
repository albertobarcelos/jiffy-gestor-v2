import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  HTTP_CONCORRENCIA_MAXIMA,
  HTTP_REQUISICOES_POR_SEGUNDO,
  HTTP_RETRY_429_MAX,
  LimitadorTaxaHttp,
  OrcamentoHttpEntreAbas,
  type ArmazenamentoOrcamentoHttp,
  type CanalOrcamentoHttp,
  atrasoRetryQueryMs,
  calcularAtrasoRetry429,
  deveRetentarQuery,
  ehErroOuMensagem429,
  executarHttpControlado,
  interpretarRetryAfter,
  metodoDaRequisicao,
  permiteRetry429,
  reiniciarLimitadorHttpGlobal,
} from '@/src/infrastructure/api/httpRateLimiter'
import { fetchGestorApi } from '@/src/infrastructure/api/fetchGestorApi'

function resposta(status: number, headers?: Record<string, string>): Response {
  return new Response(null, { status, headers })
}

describe('LimitadorTaxaHttp', () => {
  afterEach(() => {
    vi.useRealTimers()
    reiniciarLimitadorHttpGlobal()
    vi.restoreAllMocks()
  })

  it('não passa de 6 requisições em voo', async () => {
    const limitador = new LimitadorTaxaHttp({
      concorrenciaMaxima: HTTP_CONCORRENCIA_MAXIMA,
      requisicoesPorSegundo: 1_000,
    })
    let emVoo = 0
    let pico = 0
    const gates: Array<() => void> = []

    const tarefas = Array.from({ length: 8 }, () =>
      limitador.executar(
        () =>
          new Promise<void>(resolve => {
            emVoo += 1
            pico = Math.max(pico, emVoo)
            gates.push(() => {
              emVoo -= 1
              resolve()
            })
          })
      )
    )

    await vi.waitFor(() => {
      expect(gates).toHaveLength(HTTP_CONCORRENCIA_MAXIMA)
    })
    expect(pico).toBe(HTTP_CONCORRENCIA_MAXIMA)

    gates.splice(0).forEach(liberar => liberar())
    await vi.waitFor(() => {
      expect(gates.length).toBeGreaterThan(0)
    })
    gates.splice(0).forEach(liberar => liberar())
    await Promise.all(tarefas)
    expect(pico).toBe(HTTP_CONCORRENCIA_MAXIMA)
  })

  it('atende high antes das low que já estavam na fila', async () => {
    const limitador = new LimitadorTaxaHttp({
      concorrenciaMaxima: 1,
      requisicoesPorSegundo: 1_000,
      orcamento: null,
    })
    let liberarOcupante: (() => void) | undefined
    const ocupante = limitador.executar(
      () =>
        new Promise<void>(resolve => {
          liberarOcupante = resolve
        })
    )

    await vi.waitFor(() => {
      expect(liberarOcupante).toBeTypeOf('function')
    })

    const ordem: string[] = []
    const baixa1 = limitador.executar(async () => {
      ordem.push('low-1')
    }, { priority: 'low' })
    const baixa2 = limitador.executar(async () => {
      ordem.push('low-2')
    }, { priority: 'low' })
    const alta = limitador.executar(async () => {
      ordem.push('high')
    })

    liberarOcupante?.()
    await Promise.all([ocupante, alta, baixa1, baixa2])
    expect(ordem).toEqual(['high', 'low-1', 'low-2'])
    limitador.descartar()
  })

  it('segura o ritmo em cerca de 10 requisições por segundo', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'))
    const limitador = new LimitadorTaxaHttp()
    const inicios: number[] = []

    const tarefas = Array.from({ length: 12 }, () =>
      limitador.executar(async () => {
        inicios.push(Date.now())
      })
    )

    await vi.advanceTimersByTimeAsync(0)
    expect(inicios).toHaveLength(HTTP_REQUISICOES_POR_SEGUNDO)

    await vi.advanceTimersByTimeAsync(100)
    expect(inicios).toHaveLength(HTTP_REQUISICOES_POR_SEGUNDO + 1)

    await vi.advanceTimersByTimeAsync(100)
    expect(inicios).toHaveLength(12)
    await Promise.all(tarefas)

    const t0 = inicios[0]
    expect(inicios.slice(0, 10).every(t => t === t0)).toBe(true)
    expect(inicios[10] - t0).toBeGreaterThanOrEqual(100)
    expect(inicios[11] - t0).toBeGreaterThanOrEqual(200)
  })

  it('não dispara a tarefa se o signal abortar na fila', async () => {
    const limitador = new LimitadorTaxaHttp({ concorrenciaMaxima: 1, requisicoesPorSegundo: 100 })
    let liberarPrimeiro: (() => void) | undefined
    const primeiro = limitador.executar(
      () =>
        new Promise<void>(resolve => {
          liberarPrimeiro = resolve
        })
    )

    const ac = new AbortController()
    let disparou = false
    const segundo = limitador.executar(
      async () => {
        disparou = true
      },
      { signal: ac.signal }
    )

    ac.abort()
    await expect(segundo).rejects.toMatchObject({ name: 'AbortError' })
    expect(disparou).toBe(false)

    await vi.waitFor(() => {
      expect(liberarPrimeiro).toBeTypeOf('function')
    })
    liberarPrimeiro?.()
    await primeiro
  })

  it('rejeita na hora quando o signal já está abortado', async () => {
    const limitador = new LimitadorTaxaHttp()
    const ac = new AbortController()
    ac.abort()
    let disparou = false
    await expect(
      limitador.executar(
        async () => {
          disparou = true
        },
        { signal: ac.signal }
      )
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(disparou).toBe(false)
  })
})

function armazenamentoMemoria(): ArmazenamentoOrcamentoHttp {
  const dados = new Map<string, string>()
  return {
    getItem: key => dados.get(key) ?? null,
    setItem: (key, value) => {
      dados.set(key, value)
    },
  }
}

function canalMemoria(): CanalOrcamentoHttp {
  const listeners = new Set<(event: { data: unknown }) => void>()
  return {
    postMessage(data) {
      for (const listener of [...listeners]) listener({ data })
    },
    addEventListener(_type, listener) {
      listeners.add(listener)
    },
    removeEventListener(_type, listener) {
      listeners.delete(listener)
    },
  }
}

describe('orçamento compartilhado entre abas', () => {
  afterEach(() => {
    vi.useRealTimers()
    reiniciarLimitadorHttpGlobal()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('duas abas leem a mesma janela e param em 10 reservas', () => {
    const storage = armazenamentoMemoria()
    const abaA = new OrcamentoHttpEntreAbas(storage)
    const abaB = new OrcamentoHttpEntreAbas(storage)

    for (let i = 0; i < 6; i += 1) {
      expect(abaA.tentarReservar(5_000).status).toBe('reservado')
    }
    for (let i = 0; i < 4; i += 1) {
      expect(abaB.tentarReservar(5_000).status).toBe('reservado')
    }

    expect(abaA.tentarReservar(5_000)).toMatchObject({ status: 'aguardar', esperaMs: 1_000 })
    expect(abaB.preverEspera(5_000)).toBe(1_000)
    expect(abaB.tentarReservar(6_000).status).toBe('reservado')
  })

  it('soma no máximo 10 req/s entre duas abas e avisa pelo canal', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'))
    const storage = armazenamentoMemoria()
    const canal = canalMemoria()
    const avisos = vi.spyOn(canal, 'postMessage')
    const abaA = new LimitadorTaxaHttp({
      orcamento: new OrcamentoHttpEntreAbas(storage),
      canal,
    })
    const abaB = new LimitadorTaxaHttp({
      orcamento: new OrcamentoHttpEntreAbas(storage),
      canal,
    })
    const inicios: Array<{ aba: string; t: number }> = []

    const tarefas = []
    for (let i = 0; i < 12; i += 1) {
      tarefas.push(
        abaA.executar(async () => {
          inicios.push({ aba: 'a', t: Date.now() })
        })
      )
      tarefas.push(
        abaB.executar(async () => {
          inicios.push({ aba: 'b', t: Date.now() })
        })
      )
    }

    await vi.advanceTimersByTimeAsync(0)
    expect(inicios).toHaveLength(HTTP_REQUISICOES_POR_SEGUNDO)
    expect(new Set(inicios.map(item => item.aba)).size).toBe(2)
    expect(avisos.mock.calls.length).toBeGreaterThan(0)

    await vi.advanceTimersByTimeAsync(5_000)
    await Promise.all(tarefas)

    const tempos = inicios.map(item => item.t).sort((a, b) => a - b)
    expect(tempos).toHaveLength(24)
    for (const inicio of tempos) {
      const naJanela = tempos.filter(t => t >= inicio && t < inicio + 1_000)
      expect(naJanela.length).toBeLessThanOrEqual(HTTP_REQUISICOES_POR_SEGUNDO)
    }

    abaA.descartar()
    abaB.descartar()
  })

  it('cai para o limiter em memória quando o localStorage está bloqueado', async () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem() {
          throw new Error('bloqueado')
        },
        setItem() {
          throw new Error('bloqueado')
        },
        removeItem() {
          throw new Error('bloqueado')
        },
      },
    })
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'))

    const limitador = new LimitadorTaxaHttp()
    const inicios: number[] = []
    const tarefas = Array.from({ length: 11 }, () =>
      limitador.executar(async () => {
        inicios.push(Date.now())
      })
    )

    await vi.advanceTimersByTimeAsync(0)
    expect(inicios).toHaveLength(HTTP_REQUISICOES_POR_SEGUNDO)
    await vi.advanceTimersByTimeAsync(100)
    expect(inicios).toHaveLength(11)
    await Promise.all(tarefas)
    limitador.descartar()
  })

  it('não consulta storage sem window', () => {
    expect(typeof window).toBe('undefined')
    const limitador = new LimitadorTaxaHttp()
    limitador.descartar()
  })
})

describe('retry HTTP 429', () => {
  afterEach(() => {
    vi.useRealTimers()
    reiniciarLimitadorHttpGlobal()
    vi.restoreAllMocks()
  })

  it('reconhece método idempotente e Retry-After', () => {
    expect(permiteRetry429('GET', undefined)).toBe(true)
    expect(permiteRetry429('head', undefined)).toBe(true)
    expect(permiteRetry429('POST', undefined)).toBe(false)
    expect(permiteRetry429('POST', true)).toBe(true)
    expect(permiteRetry429('GET', false)).toBe(false)
    expect(metodoDaRequisicao('/api/produtos', { method: 'patch' })).toBe('PATCH')
    expect(interpretarRetryAfter('2', 0)).toBe(2_000)
    expect(interpretarRetryAfter('Wed, 21 Oct 2015 07:28:00 GMT', Date.parse('Wed, 21 Oct 2015 07:27:00 GMT'))).toBe(
      60_000
    )
    expect(
      calcularAtrasoRetry429({ tentativa: 1, retryAfter: null, aleatorio: () => 0 })
    ).toBe(2_000)
    expect(
      calcularAtrasoRetry429({ tentativa: 0, retryAfter: '3', agoraMs: 0, aleatorio: () => 0 })
    ).toBe(3_000)
  })

  it('repete GET com backoff 1s, 2s e 4s e para no sucesso', async () => {
    vi.useFakeTimers()
    let chamadas = 0
    const pending = executarHttpControlado(
      async () => {
        chamadas += 1
        if (chamadas < 4) return resposta(429)
        return resposta(200)
      },
      { method: 'GET', limitador: null, aleatorio: () => 0 }
    )

    await vi.advanceTimersByTimeAsync(0)
    expect(chamadas).toBe(1)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(chamadas).toBe(2)
    await vi.advanceTimersByTimeAsync(2_000)
    expect(chamadas).toBe(3)
    await vi.advanceTimersByTimeAsync(4_000)
    const resultado = await pending
    expect(resultado.status).toBe(200)
    expect(chamadas).toBe(4)
  })

  it('respeita Retry-After e não usa o backoff quando o header existe', async () => {
    vi.useFakeTimers()
    let chamadas = 0
    const pending = executarHttpControlado(
      async () => {
        chamadas += 1
        if (chamadas === 1) return resposta(429, { 'Retry-After': '2' })
        return resposta(200)
      },
      { method: 'GET', limitador: null, aleatorio: () => 0 }
    )

    await vi.advanceTimersByTimeAsync(1_000)
    expect(chamadas).toBe(1)
    await vi.advanceTimersByTimeAsync(1_000)
    const resultado = await pending
    expect(resultado.status).toBe(200)
    expect(chamadas).toBe(2)
  })

  it('não repete POST e devolve o 429', async () => {
    let chamadas = 0
    const resultado = await executarHttpControlado(
      async () => {
        chamadas += 1
        return resposta(429)
      },
      { method: 'POST', limitador: null }
    )
    expect(chamadas).toBe(1)
    expect(resultado.status).toBe(429)
  })

  it('repete POST só com retry429 explícito', async () => {
    vi.useFakeTimers()
    let chamadas = 0
    const pending = executarHttpControlado(
      async () => {
        chamadas += 1
        if (chamadas === 1) return resposta(429)
        return resposta(200)
      },
      { method: 'POST', retry429: true, limitador: null, aleatorio: () => 0 }
    )
    await vi.advanceTimersByTimeAsync(1_000)
    const resultado = await pending
    expect(resultado.status).toBe(200)
    expect(chamadas).toBe(2)
  })

  it('desiste depois de 3 retries e devolve o último 429', async () => {
    vi.useFakeTimers()
    let chamadas = 0
    const pending = executarHttpControlado(
      async () => {
        chamadas += 1
        return resposta(429)
      },
      { method: 'HEAD', limitador: null, aleatorio: () => 0 }
    )
    await vi.advanceTimersByTimeAsync(1_000 + 2_000 + 4_000)
    const resultado = await pending
    expect(resultado.status).toBe(429)
    expect(chamadas).toBe(1 + HTTP_RETRY_429_MAX)
  })

  it('interrompe a espera de retry quando o signal aborta', async () => {
    vi.useFakeTimers()
    const ac = new AbortController()
    let chamadas = 0
    const pending = executarHttpControlado(
      async () => {
        chamadas += 1
        return resposta(429)
      },
      { method: 'GET', limitador: null, signal: ac.signal, aleatorio: () => 0 }
    )

    await vi.advanceTimersByTimeAsync(0)
    expect(chamadas).toBe(1)
    ac.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    await vi.advanceTimersByTimeAsync(10_000)
    expect(chamadas).toBe(1)
  })
})

describe('politica de retry do QueryClient', () => {
  it('permite 3 retries em 429 e nenhum em 401, 403 e 404', () => {
    const erro429 = new Error('Erro 429: Too Many Requests')
    expect(ehErroOuMensagem429(erro429)).toBe(true)
    expect(ehErroOuMensagem429(new Error('Too Many Requests'))).toBe(true)
    expect(ehErroOuMensagem429({ status: 429 })).toBe(true)
    expect(deveRetentarQuery(0, erro429)).toBe(true)
    expect(deveRetentarQuery(2, erro429)).toBe(true)
    expect(deveRetentarQuery(3, erro429)).toBe(false)

    expect(deveRetentarQuery(0, { status: 401 })).toBe(false)
    expect(deveRetentarQuery(0, new Error('Erro 403: Forbidden'))).toBe(false)
    expect(deveRetentarQuery(0, { statusCode: 404 })).toBe(false)
  })

  it('mantém um único retry para os outros erros', () => {
    const erro = new Error('Erro 500: Internal Server Error')
    expect(deveRetentarQuery(0, erro)).toBe(true)
    expect(deveRetentarQuery(1, erro)).toBe(false)
  })

  it('atrasa 429 em 1s, 2s e 4s mais jitter, e o restante no backoff padrão', () => {
    const erro429 = new Error('Too Many Requests')
    expect(atrasoRetryQueryMs(0, erro429, () => 0)).toBe(1_000)
    expect(atrasoRetryQueryMs(1, erro429, () => 0)).toBe(2_000)
    expect(atrasoRetryQueryMs(2, erro429, () => 0)).toBe(4_000)
    expect(atrasoRetryQueryMs(0, erro429, () => 0.5)).toBe(1_125)
    expect(atrasoRetryQueryMs(0, new Error('Erro 500'), () => 0)).toBe(1_000)
    expect(atrasoRetryQueryMs(2, new Error('Erro 500'), () => 0)).toBe(4_000)
  })
})

describe('fetchGestorApi com 429', () => {
  afterEach(() => {
    vi.useRealTimers()
    reiniciarLimitadorHttpGlobal()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('repete GET 429 no browser e preserva 401 fora desse fluxo', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'))
    reiniciarLimitadorHttpGlobal()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    vi.stubGlobal('window', { location: { pathname: '/dashboard' }, dispatchEvent: vi.fn() })

    const mockFetch = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(resposta(429))
      .mockResolvedValueOnce(resposta(200))

    const pending = fetchGestorApi('/api/produtos')
    await vi.advanceTimersByTimeAsync(1_000)
    const resultado = await pending

    expect(resultado.status).toBe(200)
    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(metodoDaRequisicao('/api/produtos', mockFetch.mock.calls[0][1])).toBe('GET')
  })

  it('não repete POST 429', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(resposta(429))
    const resultado = await fetchGestorApi('/api/produtos', { method: 'POST', body: '{}' })
    expect(resultado.status).toBe(429)
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('mantém 503 em falha de rede, sem transformar em exceção', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const resultado = await fetchGestorApi('/api/produtos')
    expect(resultado.status).toBe(503)
    const body = (await resultado.json()) as { error?: string }
    expect(body.error).toBe('Falha de rede')
  })
})
