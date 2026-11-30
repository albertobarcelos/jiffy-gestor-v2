import type { CotacaoPedidoPublicoDTO } from '@/src/application/dto/delivery-publico/CotacaoPedidoPublicoDTO'
import {
  isErroCoberturaEntregaPublica,
  MSG_FORA_COBERTURA_ENTREGA_PUBLICA,
} from '@/src/domain/policies/CoberturaEntregaPublica'

export {
  isErroCoberturaEntregaPublica,
  MSG_FORA_COBERTURA_ENTREGA_PUBLICA,
} from '@/src/domain/policies/CoberturaEntregaPublica'

export {
  isErroProdutoIndisponivelCheckout,
  resolverProdutoIndisponivelDoErro,
  resolverProdutosAusentesDoCatalogo,
  type ItemCarrinhoProdutoRef,
  type ProdutoIndisponivelCarrinho,
} from '@/src/domain/policies/ProdutoIndisponivelCheckoutPublico'

export class PublicDeliveryApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: unknown
  ) {
    super(message)
    this.name = 'PublicDeliveryApiError'
  }
}

export class CotacaoDesatualizadaPublicDeliveryError extends PublicDeliveryApiError {
  readonly cotacao: CotacaoPedidoPublicoDTO

  constructor(message: string, cotacao: CotacaoPedidoPublicoDTO, details?: unknown) {
    super(message, 409, details)
    this.name = 'CotacaoDesatualizadaPublicDeliveryError'
    this.cotacao = cotacao
  }
}

export function isCotacaoDesatualizadaError(
  error: unknown
): error is CotacaoDesatualizadaPublicDeliveryError {
  return error instanceof CotacaoDesatualizadaPublicDeliveryError
}

/** Loja delivery indisponível (pendências de configuração). */
export function isEmpresaDeliveryIndisponivel(error: unknown): boolean {
  return error instanceof PublicDeliveryApiError && error.status === 403
}

export const EMPRESA_DELIVERY_FECHADA_CODE = 'EMPRESA_DELIVERY_FECHADA'

export function isEmpresaDeliveryFechadaError(error: unknown): boolean {
  if (!(error instanceof PublicDeliveryApiError) || error.status !== 409) return false
  const body = error.details
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return error.message.toLowerCase().includes('não está aberta')
  }
  const raiz = body as Record<string, unknown>
  const candidatos = [raiz.details, raiz]
  for (const bloco of candidatos) {
    if (!bloco || typeof bloco !== 'object' || Array.isArray(bloco)) continue
    const code = (bloco as Record<string, unknown>).code
    if (code === EMPRESA_DELIVERY_FECHADA_CODE) return true
  }
  return error.message.toLowerCase().includes('não está aberta')
}

/** Códigos de erro do agendamento de pedido (backend `ValidarPedidoTempoDelivery`). */
export const AGENDAMENTO_ERROR_CODES = [
  'LOJA_FECHADA_SOMENTE_AGENDADO',
  'SLOT_INVALIDO',
  'SLOT_ANTES_DO_LEAD_TIME',
  'AGENDAMENTO_DESABILITADO',
  'SLOT_LOTADO',
] as const

export type AgendamentoErrorCode = (typeof AGENDAMENTO_ERROR_CODES)[number]

function extrairCodeDoErroPublico(error: unknown): string | null {
  if (!(error instanceof PublicDeliveryApiError)) return null
  const body = error.details
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const raiz = body as Record<string, unknown>
  const candidatos = [raiz.details, raiz]
  for (const bloco of candidatos) {
    if (!bloco || typeof bloco !== 'object' || Array.isArray(bloco)) continue
    const code = (bloco as Record<string, unknown>).code
    if (typeof code === 'string') return code
  }
  return null
}

/** Código do erro de agendamento, se a falha vier de `ValidarPedidoTempoDelivery`. */
export function getAgendamentoErrorCode(error: unknown): AgendamentoErrorCode | null {
  const code = extrairCodeDoErroPublico(error)
  return (AGENDAMENTO_ERROR_CODES as readonly string[]).includes(code ?? '')
    ? (code as AgendamentoErrorCode)
    : null
}

export function isAgendamentoError(error: unknown): boolean {
  return getAgendamentoErrorCode(error) != null
}

/** Mensagem amigável para o erro de agendamento (fallback: mensagem original do backend). */
export function formatarMensagemErroAgendamento(error: unknown): string | null {
  const code = getAgendamentoErrorCode(error)
  if (!code) return null
  const mensagens: Record<AgendamentoErrorCode, string> = {
    LOJA_FECHADA_SOMENTE_AGENDADO: 'A loja está fechada agora. Escolha um horário para agendar.',
    SLOT_INVALIDO: 'Esse horário não está mais disponível. Escolha outro.',
    SLOT_ANTES_DO_LEAD_TIME: 'Esse horário é muito próximo. Escolha um horário mais à frente.',
    AGENDAMENTO_DESABILITADO: 'Agendamento indisponível para esta loja no momento.',
    SLOT_LOTADO: 'Esse horário já está lotado. Escolha outro.',
  }
  return mensagens[code]
}

function extrairPendenciasDoCorpoErro(body: unknown): string[] {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return []
  const raiz = body as Record<string, unknown>

  const candidatos: unknown[] = []
  if (raiz.details && typeof raiz.details === 'object') {
    candidatos.push((raiz.details as Record<string, unknown>).details)
    candidatos.push(raiz.details)
  }
  candidatos.push(raiz)

  for (const bloco of candidatos) {
    if (!bloco || typeof bloco !== 'object' || Array.isArray(bloco)) continue
    const pendencias = (bloco as Record<string, unknown>).pendencias
    if (!Array.isArray(pendencias)) continue
    const mensagens = pendencias
      .map(item => {
        if (!item || typeof item !== 'object') return null
        const msg = (item as Record<string, unknown>).message
        return typeof msg === 'string' && msg.trim() ? msg.trim() : null
      })
      .filter((msg): msg is string => Boolean(msg))
    if (mensagens.length) return mensagens
  }

  return []
}

/** Mensagens de pendência quando o catálogo público retorna 403. */
export function extrairMensagensPendenciasCatalogo(error: unknown): string[] {
  if (!(error instanceof PublicDeliveryApiError)) return []
  const fromDetails = extrairPendenciasDoCorpoErro(error.details)
  if (fromDetails.length) return fromDetails
  return error.message ? [error.message] : []
}

export function isPublicDeliverySlugNotFound(error: unknown): boolean {
  return (
    error instanceof PublicDeliveryApiError &&
    error.status === 404 &&
    error.message.toLowerCase().includes('empresa delivery')
  )
}

/**
 * Troca IDs de produto na mensagem da API pelos nomes do carrinho
 * (ex.: "Produto não está ativo: cuid…" → "…: X-BACON").
 * Sem alterar o backend — só melhora o toast no cardápio.
 */
export function enriquecerMensagemErroComNomesProdutos(
  message: string,
  produtos: ReadonlyArray<{ produtoId: string; produtoNome: string }>
): string {
  const msg = message.trim()
  if (!msg || produtos.length === 0) return message

  const porId = new Map<string, string>()
  for (const p of produtos) {
    const id = p.produtoId.trim()
    const nome = p.produtoNome.trim()
    if (id && nome) porId.set(id, nome)
  }
  if (porId.size === 0) return message

  let out = message
  // IDs mais longos primeiro evita colisão parcial improvável.
  const ids = [...porId.keys()].sort((a, b) => b.length - a.length)
  for (const id of ids) {
    if (!out.includes(id)) continue
    out = out.split(id).join(porId.get(id)!)
  }
  return out
}

/** Mensagens amigáveis para falhas na cotação pública (inclui rate limit 429). */
export function formatarMensagemErroCotacaoPublica(
  status: number,
  rawMessage?: string | null
): string {
  const msg = rawMessage?.trim() ?? ''

  if (status === 429) {
    return 'Muitas tentativas de calcular o frete. Aguarde cerca de 1 minuto e tente novamente.'
  }

  if (msg) {
    const lower = msg.toLowerCase()
    if (lower.includes('geolocalização') || lower.includes('geolocalizacao')) {
      return 'Este endereço ainda não tem localização para entrega. Escolha outro endereço ou cadastre um novo.'
    }
    if (lower.includes('cardápio delivery') || lower.includes('cardapio delivery')) {
      return 'O cardápio de delivery está indisponível no momento. Tente novamente mais tarde.'
    }
    if (isErroCoberturaEntregaPublica(msg)) {
      return MSG_FORA_COBERTURA_ENTREGA_PUBLICA
    }
    return msg
  }

  if (status === 400) {
    return 'Não foi possível calcular o frete com os dados informados. Verifique o endereço ou tente retirada no local.'
  }

  if (status === 403) {
    return 'A loja não está disponível para pedidos no momento.'
  }

  if (status >= 500) {
    return 'Não foi possível calcular o frete agora. Tente novamente em instantes.'
  }

  return status > 0
    ? `Não foi possível calcular o frete (erro ${status}).`
    : 'Não foi possível calcular o frete.'
}
