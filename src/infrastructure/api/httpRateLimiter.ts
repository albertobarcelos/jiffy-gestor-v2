/**
 * Controle de rajada do cliente contra o teto de 12 req/s do backend.
 *
 * - No máximo 6 requisições em voo.
 * - Fila com prioridade: `high` (padrão) é atendida antes de `low`.
 * - Token bucket de 10 req/s (rajada inicial de 10, depois 1 a cada 100ms).
 * - No browser, as abas dividem o mesmo teto de 10 req/s (janela de 1s no localStorage).
 *   Sem `window` ou com storage bloqueado, cada limiter segue só em memória.
 * - Retry de HTTP 429 só em GET/HEAD, salvo opção explícita, para não repetir mutação.
 */

export const HTTP_CONCORRENCIA_MAXIMA = 6
export const HTTP_REQUISICOES_POR_SEGUNDO = 10
export const HTTP_ORCAMENTO_JANELA_MS = 1_000
export const CHAVE_ORCAMENTO_HTTP = 'jiffy.http.orcamento.janela'
export const HTTP_RETRY_429_MAX = 3
export const HTTP_RETRY_429_BASE_MS = 1_000
export const HTTP_RETRY_429_JITTER_MS = 250
export const HTTP_RETRY_AFTER_TETO_MS = 60_000

const CANAL_ORCAMENTO_HTTP = 'jiffy.http.orcamento'
const SONDA_ORCAMENTO_HTTP = 'jiffy.http.orcamento.sonda'

const METODOS_IDEMPOTENTES = new Set(['GET', 'HEAD'])
const STATUS_SEM_RETRY_QUERY = new Set([401, 403, 404])

/** `high` é o padrão e fura a fila de `low`. */
export type PrioridadeHttp = 'high' | 'low'

type Cancelamento = { cancel: () => void }

type Waiter = {
  resolve: () => void
  reject: (error: unknown) => void
  signal?: AbortSignal | null
  onAbort?: () => void
  priority: PrioridadeHttp
}

export type ArmazenamentoOrcamentoHttp = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export type CanalOrcamentoHttp = {
  postMessage(data: { tipo: 'reserva'; origem: string }): void
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void
  removeEventListener(type: 'message', listener: (event: { data: unknown }) => void): void
}

export type ReservaOrcamentoHttp =
  | { status: 'reservado' }
  | { status: 'aguardar'; esperaMs: number }
  | { status: 'indisponivel' }

export type OpcoesOrcamentoHttp = {
  capacidade?: number
  janelaMs?: number
  chave?: string
}

export type OpcoesLimitadorTaxaHttp = {
  concorrenciaMaxima?: number
  requisicoesPorSegundo?: number
  agora?: () => number
  agendar?: (fn: () => void, ms: number) => Cancelamento
  /** `null` desliga o orçamento compartilhado. Omitido: liga no browser se o storage existir. */
  orcamento?: OrcamentoHttpEntreAbas | null
  /** Canal para acordar as outras abas. Omitido: `BroadcastChannel` só no modo automático. */
  canal?: CanalOrcamentoHttp | null
}

/**
 * Janela deslizante de 1s compartilhada entre abas via `localStorage`.
 * Quem não consegue gravar devolve `indisponivel` para o limiter cair na memória.
 */
export class OrcamentoHttpEntreAbas {
  private readonly capacidade: number
  private readonly janelaMs: number
  private readonly chave: string

  constructor(private readonly storage: ArmazenamentoOrcamentoHttp, opcoes: OpcoesOrcamentoHttp = {}) {
    this.capacidade = Math.max(1, opcoes.capacidade ?? HTTP_REQUISICOES_POR_SEGUNDO)
    this.janelaMs = Math.max(1, opcoes.janelaMs ?? HTTP_ORCAMENTO_JANELA_MS)
    this.chave = opcoes.chave ?? CHAVE_ORCAMENTO_HTTP
  }

  /** `null` quando o storage falha. `0` quando ainda cabe requisição na janela. */
  preverEspera(agora: number): number | null {
    const atuais = this.ler(agora)
    if (atuais === null) return null
    if (atuais.length < this.capacidade) return 0
    return this.esperaParaLiberar(atuais, agora)
  }

  tentarReservar(agora: number): ReservaOrcamentoHttp {
    const atuais = this.ler(agora)
    if (atuais === null) return { status: 'indisponivel' }
    if (atuais.length >= this.capacidade) {
      return { status: 'aguardar', esperaMs: this.esperaParaLiberar(atuais, agora) }
    }

    try {
      this.storage.setItem(this.chave, JSON.stringify([...atuais, agora]))
    } catch {
      return { status: 'indisponivel' }
    }

    const confirmado = this.ler(agora)
    if (confirmado === null) return { status: 'indisponivel' }
    if (confirmado.length <= this.capacidade) return { status: 'reservado' }

    const indice = confirmado.lastIndexOf(agora)
    if (indice >= 0) {
      const semEste = confirmado.slice()
      semEste.splice(indice, 1)
      try {
        this.storage.setItem(this.chave, JSON.stringify(semEste))
      } catch {
        return { status: 'indisponivel' }
      }
    }

    const restante = this.ler(agora)
    if (restante === null) return { status: 'indisponivel' }
    return {
      status: 'aguardar',
      esperaMs: this.esperaParaLiberar(restante.length > 0 ? restante : atuais, agora),
    }
  }

  private ler(agora: number): number[] | null {
    let raw: string | null
    try {
      raw = this.storage.getItem(this.chave)
    } catch {
      return null
    }
    if (!raw) return []

    try {
      const parsed = JSON.parse(raw) as unknown
      if (!Array.isArray(parsed)) return []
      return parsed.filter(
        (item): item is number =>
          typeof item === 'number' &&
          Number.isFinite(item) &&
          item <= agora &&
          agora - item < this.janelaMs
      )
    } catch {
      return []
    }
  }

  private esperaParaLiberar(timestamps: number[], agora: number): number {
    if (timestamps.length === 0) return 1
    const maisAntigo = timestamps.reduce((min, item) => Math.min(min, item), agora)
    return Math.max(1, this.janelaMs - (agora - maisAntigo))
  }
}

function armazenamentoLocalSeguro(): ArmazenamentoOrcamentoHttp | null {
  try {
    if (typeof window === 'undefined') return null
    const storage = window.localStorage
    if (!storage) return null
    storage.setItem(SONDA_ORCAMENTO_HTTP, '1')
    storage.removeItem(SONDA_ORCAMENTO_HTTP)
    return storage
  } catch {
    return null
  }
}

function abrirCanalOrcamento(): { canal: CanalOrcamentoHttp; fechar: () => void } | null {
  try {
    if (typeof BroadcastChannel === 'undefined') return null
    const bruto = new BroadcastChannel(CANAL_ORCAMENTO_HTTP)
    const canal: CanalOrcamentoHttp = {
      postMessage: data => bruto.postMessage(data),
      addEventListener: (type, listener) => {
        bruto.addEventListener(type, listener as unknown as EventListener)
      },
      removeEventListener: (type, listener) => {
        bruto.removeEventListener(type, listener as unknown as EventListener)
      },
    }
    return {
      canal,
      fechar: () => bruto.close(),
    }
  } catch {
    return null
  }
}

function criarCoordenacaoOrcamentoNavegador(): {
  orcamento: OrcamentoHttpEntreAbas
  canal: CanalOrcamentoHttp | null
  fechar: (() => void) | null
} | null {
  const storage = armazenamentoLocalSeguro()
  if (!storage) return null
  const canal = abrirCanalOrcamento()
  return {
    orcamento: new OrcamentoHttpEntreAbas(storage),
    canal: canal?.canal ?? null,
    fechar: canal?.fechar ?? null,
  }
}

export type OpcoesExecucaoHttp = {
  method?: string
  /** `true` força retry; `false` desliga; omitido = só GET/HEAD. */
  retry429?: boolean
  signal?: AbortSignal | null
  /** Retries adicionais depois do primeiro 429. Default: 3. */
  maxRetries?: number
  /** `null` executa sem fila. Omitido: fila global só no browser. */
  limitador?: LimitadorTaxaHttp | null
  /** Default `high`. `low` espera atrás de toda a fila alta. */
  priority?: PrioridadeHttp
  esperar?: (ms: number, signal?: AbortSignal | null) => Promise<void>
  aleatorio?: () => number
  agora?: () => number
}

function agendadorPadrao(fn: () => void, ms: number): Cancelamento {
  const id = setTimeout(fn, ms)
  return { cancel: () => clearTimeout(id) }
}

export function criarErroAbort(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError')
}

export function ehAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

export function metodoDaRequisicao(input: RequestInfo | URL, init?: RequestInit): string {
  if (init?.method && init.method.trim()) return init.method.trim().toUpperCase()
  if (typeof Request !== 'undefined' && input instanceof Request) {
    return input.method.toUpperCase()
  }
  return 'GET'
}

export function permiteRetry429(method: string | undefined, retry429?: boolean): boolean {
  if (retry429 === false) return false
  if (retry429 === true) return true
  return METODOS_IDEMPOTENTES.has((method ?? 'GET').toUpperCase())
}

export function interpretarRetryAfter(valor: string | null, agoraMs: number): number | null {
  if (!valor) return null
  const texto = valor.trim()
  if (!texto) return null
  if (/^\d+(\.\d+)?$/.test(texto)) {
    const segundos = Number(texto)
    if (!Number.isFinite(segundos) || segundos < 0) return null
    return Math.min(Math.round(segundos * 1000), HTTP_RETRY_AFTER_TETO_MS)
  }
  const data = Date.parse(texto)
  if (Number.isNaN(data)) return null
  return Math.min(Math.max(0, data - agoraMs), HTTP_RETRY_AFTER_TETO_MS)
}

export function calcularAtrasoRetry429(params: {
  tentativa: number
  retryAfter: string | null
  agoraMs?: number
  aleatorio?: () => number
}): number {
  const header = interpretarRetryAfter(params.retryAfter, params.agoraMs ?? Date.now())
  if (header != null) return header
  const base = HTTP_RETRY_429_BASE_MS * 2 ** Math.max(0, params.tentativa)
  const aleatorio = params.aleatorio ?? Math.random
  const jitter = Math.floor(aleatorio() * HTTP_RETRY_429_JITTER_MS)
  return base + jitter
}

export class LimitadorTaxaHttp {
  private readonly concorrenciaMaxima: number
  private readonly intervaloMs: number
  private readonly capacidade: number
  private readonly agora: () => number
  private readonly agendar: (fn: () => void, ms: number) => Cancelamento

  private tokens: number
  private ultimoReabastecimento: number
  private emVoo = 0
  private filaAlta: Waiter[] = []
  private filaBaixa: Waiter[] = []
  private timer: Cancelamento | null = null
  private encerrado = false
  private orcamento: OrcamentoHttpEntreAbas | null
  private canal: CanalOrcamentoHttp | null
  private fecharCanal: (() => void) | null
  private onMensagemCanal?: (event: { data: unknown }) => void
  private readonly instanciaId = `aba-${Math.random().toString(36).slice(2)}`
  private ultimaEsperaMs: number

  constructor(opcoes: OpcoesLimitadorTaxaHttp = {}) {
    const taxa = Math.max(1, opcoes.requisicoesPorSegundo ?? HTTP_REQUISICOES_POR_SEGUNDO)
    this.concorrenciaMaxima = Math.max(1, opcoes.concorrenciaMaxima ?? HTTP_CONCORRENCIA_MAXIMA)
    this.intervaloMs = Math.max(1, Math.round(1000 / taxa))
    this.capacidade = taxa
    this.agora = opcoes.agora ?? Date.now
    this.agendar = opcoes.agendar ?? agendadorPadrao
    this.tokens = this.capacidade
    this.ultimoReabastecimento = this.agora()
    this.ultimaEsperaMs = this.intervaloMs

    const coordenacao = 'orcamento' in opcoes ? null : criarCoordenacaoOrcamentoNavegador()
    this.orcamento =
      'orcamento' in opcoes ? (opcoes.orcamento ?? null) : (coordenacao?.orcamento ?? null)
    if (opcoes.canal !== undefined) {
      this.canal = opcoes.canal
      this.fecharCanal = null
      coordenacao?.fechar?.()
    } else {
      this.canal = coordenacao?.canal ?? null
      this.fecharCanal = coordenacao?.fechar ?? null
    }
    this.inscreverCanal()
  }

  async executar<T>(
    tarefa: () => Promise<T>,
    opcoes?: { signal?: AbortSignal | null; priority?: PrioridadeHttp }
  ): Promise<T> {
    await this.adquirir(opcoes?.signal, opcoes?.priority ?? 'high')
    try {
      return await tarefa()
    } finally {
      this.liberar()
    }
  }

  descartar(): void {
    this.encerrado = true
    this.timer?.cancel()
    this.timer = null
    this.soltarCanal()
    const pendentes = [...this.filaAlta.splice(0), ...this.filaBaixa.splice(0)]
    for (const waiter of pendentes) {
      this.soltarAbort(waiter)
      waiter.reject(criarErroAbort())
    }
  }

  private adquirir(signal: AbortSignal | null | undefined, priority: PrioridadeHttp): Promise<void> {
    if (this.encerrado || signal?.aborted) return Promise.reject(criarErroAbort())

    const agora = this.agora()
    if (
      !this.temFila() &&
      this.emVoo < this.concorrenciaMaxima &&
      this.msAteToken(agora) === 0 &&
      this.consumirToken(agora)
    ) {
      this.emVoo += 1
      return Promise.resolve()
    }

    return new Promise<void>((resolve, reject) => {
      const waiter: Waiter = { resolve, reject, signal, priority }
      if (signal) {
        waiter.onAbort = () => {
          this.removerDaFila(waiter)
          reject(criarErroAbort())
          this.pump()
        }
        signal.addEventListener('abort', waiter.onAbort, { once: true })
      }
      this.enfileirar(waiter)
      this.pump()
    })
  }

  private liberar(): void {
    this.emVoo = Math.max(0, this.emVoo - 1)
    if (!this.encerrado) this.pump()
  }

  private pump(): void {
    if (this.encerrado) return

    while (this.temFila() && this.emVoo < this.concorrenciaMaxima) {
      const agora = this.agora()
      const espera = this.msAteToken(agora)
      if (espera > 0) {
        this.agendarPump(espera)
        return
      }
      if (!this.consumirToken(agora)) {
        this.agendarPump(this.ultimaEsperaMs)
        return
      }

      const waiter = this.proximoDaFila()
      if (!waiter) return
      if (waiter.signal?.aborted) {
        this.soltarAbort(waiter)
        continue
      }
      this.emVoo += 1
      this.soltarAbort(waiter)
      waiter.resolve()
    }
  }

  private agendarPump(ms: number): void {
    if (this.timer || this.encerrado) return
    this.timer = this.agendar(() => {
      this.timer = null
      this.pump()
    }, Math.max(1, ms))
  }

  private reabastecer(agora: number): void {
    const decorrido = agora - this.ultimoReabastecimento
    const inteiros = Math.floor(decorrido / this.intervaloMs)
    if (inteiros <= 0) return
    this.tokens = Math.min(this.capacidade, this.tokens + inteiros)
    this.ultimoReabastecimento += inteiros * this.intervaloMs
  }

  private consumirToken(agora: number): boolean {
    const esperaLocal = this.atrasoTokenLocal(agora)
    if (esperaLocal > 0) {
      this.ultimaEsperaMs = esperaLocal
      return false
    }

    if (this.orcamento) {
      const reserva = this.orcamento.tentarReservar(agora)
      if (reserva.status === 'indisponivel') {
        this.desligarOrcamento()
      } else if (reserva.status === 'aguardar') {
        this.ultimaEsperaMs = reserva.esperaMs
        return false
      }
    }

    this.tokens -= 1
    if (this.canal && this.orcamento) this.notificarOutrasAbas()
    return true
  }

  private msAteToken(agora: number): number {
    const local = this.atrasoTokenLocal(agora)
    if (!this.orcamento) return local
    const global = this.orcamento.preverEspera(agora)
    if (global === null) {
      this.desligarOrcamento()
      return local
    }
    if (local === 0 && global === 0) return 0
    return Math.max(local, global)
  }

  private atrasoTokenLocal(agora: number): number {
    this.reabastecer(agora)
    if (this.tokens >= 1) return 0
    const falta = this.intervaloMs - (agora - this.ultimoReabastecimento)
    return Math.max(1, falta)
  }

  private desligarOrcamento(): void {
    this.orcamento = null
    this.soltarCanal()
  }

  private inscreverCanal(): void {
    if (!this.canal) return
    this.onMensagemCanal = event => {
      const origem = (event.data as { origem?: unknown } | null)?.origem
      if (origem === this.instanciaId || this.encerrado) return
      queueMicrotask(() => {
        if (this.encerrado) return
        this.timer?.cancel()
        this.timer = null
        this.pump()
      })
    }
    this.canal.addEventListener('message', this.onMensagemCanal)
  }

  private notificarOutrasAbas(): void {
    if (!this.canal) return
    try {
      this.canal.postMessage({ tipo: 'reserva', origem: this.instanciaId })
    } catch {
      // O localStorage continua sendo a fonte do orçamento.
    }
  }

  private soltarCanal(): void {
    if (this.canal && this.onMensagemCanal) {
      this.canal.removeEventListener('message', this.onMensagemCanal)
    }
    this.onMensagemCanal = undefined
    this.canal = null
    if (!this.fecharCanal) return
    try {
      this.fecharCanal()
    } catch {
      // Canal já encerrado.
    }
    this.fecharCanal = null
  }

  private temFila(): boolean {
    return this.filaAlta.length > 0 || this.filaBaixa.length > 0
  }

  private enfileirar(waiter: Waiter): void {
    if (waiter.priority === 'low') this.filaBaixa.push(waiter)
    else this.filaAlta.push(waiter)
  }

  /** Alta sempre na frente. Dentro da mesma prioridade, a ordem é a de chegada. */
  private proximoDaFila(): Waiter | undefined {
    return this.filaAlta.shift() ?? this.filaBaixa.shift()
  }

  private removerDaFila(waiter: Waiter): void {
    this.retirar(this.filaAlta, waiter)
    this.retirar(this.filaBaixa, waiter)
    this.soltarAbort(waiter)
  }

  private retirar(fila: Waiter[], waiter: Waiter): void {
    const indice = fila.indexOf(waiter)
    if (indice >= 0) fila.splice(indice, 1)
  }

  private soltarAbort(waiter: Waiter): void {
    if (waiter.signal && waiter.onAbort) {
      waiter.signal.removeEventListener('abort', waiter.onAbort)
      waiter.onAbort = undefined
    }
  }
}

let limitadorGlobal = new LimitadorTaxaHttp()

export function obterLimitadorHttpGlobal(): LimitadorTaxaHttp {
  return limitadorGlobal
}

export function reiniciarLimitadorHttpGlobal(): void {
  limitadorGlobal.descartar()
  limitadorGlobal = new LimitadorTaxaHttp()
}

export function esperarComSinal(ms: number, signal?: AbortSignal | null): Promise<void> {
  if (signal?.aborted) return Promise.reject(criarErroAbort())
  if (ms <= 0) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(criarErroAbort())
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function limitadorEfetivo(opcoes: OpcoesExecucaoHttp): LimitadorTaxaHttp | null {
  if (opcoes.limitador !== undefined) return opcoes.limitador
  if (typeof window === 'undefined') return null
  return obterLimitadorHttpGlobal()
}

/**
 * Executa o fetch já limitado e, em 429 de método idempotente, espera e tenta de novo.
 * A vaga de concorrência é liberada antes do backoff.
 */
export async function executarHttpControlado(
  executar: () => Promise<Response>,
  opcoes: OpcoesExecucaoHttp = {}
): Promise<Response> {
  const limitador = limitadorEfetivo(opcoes)
  const signal = opcoes.signal ?? null
  const permitir = permiteRetry429(opcoes.method, opcoes.retry429)
  const maxRetries = opcoes.maxRetries ?? HTTP_RETRY_429_MAX
  const esperar = opcoes.esperar ?? esperarComSinal
  const aleatorio = opcoes.aleatorio ?? Math.random
  const agora = opcoes.agora ?? Date.now

  const disparar = () =>
    limitador ? limitador.executar(executar, { signal, priority: opcoes.priority }) : executar()

  let resposta = await disparar()
  if (!permitir) return resposta

  for (let tentativa = 0; tentativa < maxRetries && resposta.status === 429; tentativa += 1) {
    const atraso = calcularAtrasoRetry429({
      tentativa,
      retryAfter: resposta.headers.get('Retry-After'),
      agoraMs: agora(),
      aleatorio,
    })
    await esperar(atraso, signal)
    resposta = await disparar()
  }

  return resposta
}

export function textoDoErro(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return ''
}

export function statusHttpDoErro(error: unknown): number | null {
  if (error && typeof error === 'object') {
    const rec = error as {
      status?: unknown
      statusCode?: unknown
      response?: { status?: unknown }
    }
    for (const candidate of [rec.status, rec.statusCode, rec.response?.status]) {
      if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate
    }
  }

  const texto = textoDoErro(error)
  const statusNaMensagem = texto.match(/\b(401|403|404|429)\b/)
  if (statusNaMensagem) return Number(statusNaMensagem[1])
  if (/too many requests/i.test(texto)) return 429
  return null
}

export function ehErroOuMensagem429(error: unknown): boolean {
  if (statusHttpDoErro(error) === 429) return true
  return /too many requests/i.test(textoDoErro(error))
}

/**
 * `failureCount` do React Query começa em 0 na primeira falha.
 * 429: até 3 retries. 401/403/404: nenhum. Demais: 1 retry.
 */
export function deveRetentarQuery(failureCount: number, error: unknown): boolean {
  const status = statusHttpDoErro(error)
  if (status != null && STATUS_SEM_RETRY_QUERY.has(status)) return false
  if (ehErroOuMensagem429(error)) return failureCount < HTTP_RETRY_429_MAX
  return failureCount < 1
}

export function atrasoRetryQueryMs(
  failureCount: number,
  error: unknown,
  aleatorio: () => number = Math.random
): number {
  if (ehErroOuMensagem429(error)) {
    const base = HTTP_RETRY_429_BASE_MS * 2 ** Math.max(0, failureCount)
    return base + Math.floor(aleatorio() * HTTP_RETRY_429_JITTER_MS)
  }
  return Math.min(1000 * 2 ** failureCount, 30_000)
}
