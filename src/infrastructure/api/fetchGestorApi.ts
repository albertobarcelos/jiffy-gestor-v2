import { fetchTenantRefreshAccessToken } from '@/src/shared/utils/fetchTenantRefreshAccessToken'
import { JIFFY_SESSION_EXPIRED_EVENT } from '@/src/shared/constants/sessionCoordinator'
import { getTabTenantToken, setTabTenantToken } from '@/src/shared/utils/tabSession'
import { getGestorApiSession } from '@/src/infrastructure/api/gestorApiSession'
import {
  criarErroAbort,
  ehAbortError,
  executarHttpControlado,
  metodoDaRequisicao,
  type PrioridadeHttp,
} from '@/src/infrastructure/api/httpRateLimiter'

const PUBLIC_AUTH_PATHS = [
  '/login',
  '/registro',
  '/esqueci-senha',
  '/redefinir-senha',
  '/confirmar-email',
  '/notas-fiscais',
]

function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some(p => pathname === p || pathname.startsWith(`${p}/`))
}

function requestPathname(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    if (input.startsWith('http://') || input.startsWith('https://')) {
      return new URL(input).pathname
    }
    const q = input.indexOf('?')
    return q >= 0 ? input.slice(0, q) : input
  }
  if (input instanceof Request) {
    return new URL(input.url).pathname
  }
  return input.pathname
}

function respostaFalhaDeRede(pathname: string, error: unknown): Response {
  const message = error instanceof Error ? error.message : 'Falha de rede'
  console.warn(`[fetchGestorApi] ${pathname}: ${message}`)
  return new Response(JSON.stringify({ error: 'Falha de rede' }), {
    status: 503,
    headers: { 'Content-Type': 'application/json' },
  })
}

function shouldRetryGestorSessionAfter401(pathname: string): boolean {
  if (!pathname.startsWith('/api/')) {
    return false
  }
  if (pathname === '/api/auth/refresh-token') {
    return false
  }
  if (pathname.startsWith('/api/auth/login')) {
    return false
  }
  if (pathname.startsWith('/api/auth/usuario/')) {
    const rest = pathname.slice('/api/auth/usuario/'.length)
    if (
      rest.startsWith('registro') ||
      rest.startsWith('auto-registro') ||
      rest.startsWith('confirmar-email') ||
      rest.startsWith('redefinir-senha') ||
      rest.startsWith('esqueci-senha') ||
      rest.startsWith('reenviar-confirmacao') ||
      rest === 'me' ||
      rest.startsWith('me/senha')
    ) {
      return false
    }
  }
  if (pathname.startsWith('/api/public/')) {
    return false
  }
  if (pathname.startsWith('/api/consulta-cnpj')) {
    return false
  }
  if (pathname.startsWith('/api/consulta-cep')) {
    return false
  }
  return true
}

export type FetchGestorApiOptions = RequestInit & {
  /** Se `false`, não tenta refresh + retry em 401. Default: `true`. */
  autoRefresh?: boolean
  /**
   * Retry em HTTP 429.
   * Omitido: só GET e HEAD. `true` força. `false` nunca (mutações continuam sem retry).
   */
  retry429?: boolean
  /**
   * Fila do limiter. `low` espera atrás de `high` (padrão).
   * `auto` é o hint nativo do fetch e entra na fila como `high`.
   */
  priority?: 'high' | 'low' | 'auto'
}

function prioridadeDaFila(priority: RequestInit['priority']): PrioridadeHttp {
  return priority === 'low' ? 'low' : 'high'
}

/** GETs idênticos em voo compartilham uma única ida à rede. */
const getsEmVoo = new Map<string, Promise<Response>>()

function urlDaRequisicao(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.toString()
  return input.url
}

function requisicaoTemCorpo(input: RequestInfo | URL, init: RequestInit): boolean {
  if (init.body != null) return true
  if (typeof Request !== 'undefined' && input instanceof Request) return input.body != null
  return false
}

function chaveGetCoalescido(url: string, authorization: string | null): string {
  return `${url}\u0000${authorization ?? ''}`
}

function aguardarOuAbortar(
  signal: AbortSignal | null | undefined,
  promessa: Promise<Response>
): Promise<Response> {
  if (!signal) return promessa
  if (signal.aborted) return Promise.reject(criarErroAbort())

  return new Promise((resolve, reject) => {
    const onAbort = () => reject(criarErroAbort())
    signal.addEventListener('abort', onAbort, { once: true })
    promessa.then(
      valor => {
        signal.removeEventListener('abort', onAbort)
        resolve(valor)
      },
      erro => {
        signal.removeEventListener('abort', onAbort)
        reject(erro)
      }
    )
  })
}

async function dispararFetchControlado(
  input: RequestInfo | URL,
  init: RequestInit,
  pathname: string,
  retry429: boolean | undefined,
  priority: PrioridadeHttp | undefined
): Promise<Response> {
  try {
    return await executarHttpControlado(
      async () => {
        try {
          return await fetch(input, init)
        } catch (error) {
          return respostaFalhaDeRede(pathname, error)
        }
      },
      {
        method: metodoDaRequisicao(input, init),
        retry429,
        priority,
        signal: init.signal ?? null,
      }
    )
  } catch (error) {
    if (ehAbortError(error)) throw error
    return respostaFalhaDeRede(pathname, error)
  }
}

/**
 * GETs iguais (URL + Authorization, sem body) em voo gastam 1 vaga do limiter.
 * Cada chamador recebe `response.clone()`. Signal já abortado não entra no grupo.
 */
function buscarComCoalescencia(
  input: RequestInfo | URL,
  init: RequestInit,
  pathname: string,
  retry429: boolean | undefined,
  priority: PrioridadeHttp | undefined
): Promise<Response> {
  const method = metodoDaRequisicao(input, init)
  const signal = init.signal ?? null
  const podeCoalescer = method === 'GET' && !requisicaoTemCorpo(input, init) && !signal?.aborted

  const disparar = () => dispararFetchControlado(input, init, pathname, retry429, priority)
  if (!podeCoalescer) return disparar()

  const chave = chaveGetCoalescido(
    urlDaRequisicao(input),
    new Headers(init.headers ?? {}).get('authorization')
  )
  const emVoo = getsEmVoo.get(chave)
  if (emVoo) return aguardarOuAbortar(signal, emVoo.then(response => response.clone()))

  const promessa = disparar().finally(() => {
    if (getsEmVoo.get(chave) === promessa) getsEmVoo.delete(chave)
  })
  getsEmVoo.set(chave, promessa)
  return promessa.then(response => response.clone())
}

/**
 * `fetch` para rotas `/api/*` do próprio app.
 * Token da sessão vem da porta `configureGestorApiSession` (presentation).
 */
export async function fetchGestorApi(
  input: RequestInfo | URL,
  init?: FetchGestorApiOptions
): Promise<Response> {
  const { autoRefresh = true, retry429, ...fetchInit } = init ?? {}
  const priority = prioridadeDaFila(init?.priority)
  const session = getGestorApiSession()

  const existingAuth = new Headers(fetchInit.headers ?? {}).get('authorization')
  let headersComToken = fetchInit.headers
  if (!existingAuth) {
    const tenantToken = session?.getAccessToken() || getTabTenantToken()
    if (tenantToken) {
      const h = new Headers(fetchInit.headers ?? {})
      h.set('Authorization', `Bearer ${tenantToken}`)
      headersComToken = h
    }
  }

  const nextInit: RequestInit = {
    ...fetchInit,
    headers: headersComToken,
    credentials: fetchInit.credentials ?? 'include',
  }

  const pathname = requestPathname(input)
  const response = await buscarComCoalescencia(input, nextInit, pathname, retry429, priority)

  if (response.status !== 401 || !autoRefresh || typeof window === 'undefined') {
    return response
  }

  if (!shouldRetryGestorSessionAfter401(pathname)) {
    return response
  }

  const newToken = await fetchTenantRefreshAccessToken()
  if (!newToken) {
    if (!isPublicAuthPath(window.location.pathname)) {
      window.dispatchEvent(new CustomEvent(JIFFY_SESSION_EXPIRED_EVENT))
    }
    return response
  }

  if (session) {
    if (!session.syncAccessToken(newToken)) {
      if (!isPublicAuthPath(window.location.pathname)) {
        window.dispatchEvent(new CustomEvent(JIFFY_SESSION_EXPIRED_EVENT))
      }
      return response
    }
  } else {
    setTabTenantToken(newToken)
  }

  const retryHeaders = new Headers(fetchInit.headers)
  retryHeaders.set('Authorization', `Bearer ${newToken}`)

  return buscarComCoalescencia(
    input,
    { ...nextInit, headers: retryHeaders },
    pathname,
    retry429,
    priority
  )
}
