import { isPedidoEntregaKanban } from '@/src/shared/helpers/pedidoEntregaKanban'
import type { FluxoPagamentoEntrega } from '@/src/domain/types/vendaDetalhe'
import { EtapaOperacionalDelivery } from '@/src/domain/value-objects/EtapaOperacionalDelivery'
import {
  StatusFiscalVenda,
  primeiroStatusFiscalNaoVazio,
} from '@/src/domain/value-objects/StatusFiscalVenda'
import type { StatusFiscalVendaValor } from '@/src/domain/types/statusFiscalVenda'
import type { ColunaKanbanFiscalId } from '@/src/domain/types/kanbanPedido'
import type { ContextoEntregaDeliveryApi } from '@/src/application/dto/api/pedidoDeliveryApi'
import { derivarFluxoPagamentoEntregaDeliverySummary } from '@/src/application/mappers/DeliveryFluxoPagamentoMapper'
import { canonicalizarAliasOrigemApi } from '@/src/application/mappers/canonicalizarAliasOrigemApi'

/** Cobrança resumida da listagem delivery (Kanban). */
export type CobrancaKanbanDeliveryResumo = {
  meioPagamentoId: string
  status: string
  momentoCobranca?: string
}

/** Entregador resumido no card delivery (summary). */
export type EntregadorKanbanDeliveryResumo = {
  id: string
  nome: string | null
  telefone: string | null
}

/**
 * Status fiscal exibido no Kanban / DTO unificado.
 *
 * Alinhamento com o detalhe da venda (NovoPedidoModal): lá o fiscal costuma vir em `resumoFiscal.status`.
 * No GET /vendas/unificado o backend costuma expor `statusFiscal` na raiz; em alguns casos só um dos dois vem
 * preenchido (ou a raiz vem string vazia). Ordem de prioridade:
 * 1) `statusFiscal` (raiz)  2) `status_fiscal` (raiz)  3) `resumoFiscal.status`  4) `resumoFiscal.statusFiscal`
 *
 * Depois: trim + UPPER para bater com === 'REJEITADA' no VendasKanban e StatusFiscalBadge.
 */
function normalizarStatusFiscalUnificado(
  item: Record<string, unknown>
): VendaUnificadaDTO['statusFiscal'] {
  const rf =
    item.resumoFiscal && typeof item.resumoFiscal === 'object'
      ? (item.resumoFiscal as Record<string, unknown>)
      : null

  return (
    primeiroStatusFiscalNaoVazio(
      item.statusFiscal,
      item.status_fiscal,
      rf?.status,
      rf?.statusFiscal
    )?.valor ?? null
  )
}

/** Evita Boolean("false") === true se a API enviar string */
function parseSolicitarEmissaoFiscal(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw
  if (typeof raw === 'string') {
    const t = raw.trim().toLowerCase()
    if (t === 'true' || t === '1') return true
    if (t === 'false' || t === '0' || t === '') return false
  }
  return Boolean(raw)
}

/** Etapa logística canônica: `statusDelivery` (API delivery) ou `statusEtapaOperacional` (unificado). */
function extrairStatusEtapaOperacional(item: Record<string, unknown>): string | null {
  const keys = [
    'statusDelivery',
    'status_delivery',
    'statusEtapaOperacional',
    'status_etapa_operacional',
  ] as const
  for (const k of keys) {
    const v = item[k]
    if (v != null && String(v).trim() !== '') return String(v).trim()
  }
  return null
}

function resumoFiscalRecord(item: Record<string, unknown>): Record<string, unknown> | null {
  return item.resumoFiscal && typeof item.resumoFiscal === 'object'
    ? (item.resumoFiscal as Record<string, unknown>)
    : null
}

/** Última alteração na venda ou no resumo fiscal (listagem unificada). */
function extrairDataUltimaModificacao(item: Record<string, unknown>): string | null {
  const keys = [
    'dataUltimaModificacao',
    'DataUltimaModificacao',
    'data_ultima_modificacao',
  ] as const
  for (const k of keys) {
    const v = item[k]
    if (v != null && String(v).trim() !== '') return String(v).trim()
  }

  const rf = resumoFiscalRecord(item)
  if (rf) {
    for (const k of ['dataUltimaModificacao', 'data_ultima_modificacao'] as const) {
      const v = rf[k]
      if (v != null && String(v).trim() !== '') return String(v).trim()
    }
  }

  return null
}

function extrairRetornoSefaz(item: Record<string, unknown>): string | null {
  const keys = ['retornoSefaz', 'RetornoSefaz', 'retorno_sefaz'] as const
  for (const k of keys) {
    const v = item[k]
    if (v != null && String(v).trim() !== '') return String(v).trim()
  }

  const rf = resumoFiscalRecord(item)
  if (rf) {
    for (const k of ['retornoSefaz', 'retorno_sefaz'] as const) {
      const v = rf[k]
      if (v != null && String(v).trim() !== '') return String(v).trim()
    }
  }

  return null
}

/** Número da mesa (vendas PDV tipo mesa) — GET /vendas/unificado. */
function extrairNumeroMesa(item: Record<string, unknown>): string | number | null {
  const raw = item.numeroMesa ?? item.numero_mesa
  if (raw == null) return null
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  const s = String(raw).trim()
  return s || null
}

/** Observações do pedido — GET /vendas/unificado (array de strings). */
function extrairObservacoesArray(item: Record<string, unknown>): string[] | undefined {
  const raw = item.observacoes ?? item.observacao
  if (raw == null) return undefined

  if (Array.isArray(raw)) {
    const textos = raw
      .map(entry => {
        if (typeof entry === 'string') return entry.trim()
        if (entry && typeof entry === 'object' && 'observacao' in entry) {
          return String((entry as { observacao?: string }).observacao ?? '').trim()
        }
        return ''
      })
      .filter(Boolean)
    return textos.length > 0 ? textos : undefined
  }

  if (typeof raw === 'string') {
    const t = raw.trim()
    return t ? [t] : undefined
  }

  return undefined
}

function extrairIsoOpcional(item: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const k of keys) {
    const raw = item[k]
    if (raw != null && String(raw).trim() !== '') return String(raw).trim()
  }
  return null
}

function extrairPrevisaoEntregaEm(item: Record<string, unknown>): string | null {
  return extrairIsoOpcional(item, ['previsaoEntregaEm', 'previsaoEntrega', 'previsao_entrega_em'])
}

function extrairDataInicioPreparo(item: Record<string, unknown>): string | null {
  return extrairIsoOpcional(item, ['dataInicioPreparo', 'data_inicio_preparo'])
}

function extrairDataFinalizacaoPreparo(item: Record<string, unknown>): string | null {
  return extrairIsoOpcional(item, [
    'dataFinalizacaoPreparo',
    'data_finalizacao_preparo',
    'dataPronto',
    'data_pronto',
  ])
}

function extrairPedidoAgendado(item: Record<string, unknown>): boolean {
  const raw = item.pedidoAgendado ?? item.pedido_agendado
  return raw === true || raw === 'true'
}

function extrairSlotInicio(item: Record<string, unknown>): string | null {
  return extrairIsoOpcional(item, ['slotInicio', 'slot_inicio'])
}

function extrairSlotFim(item: Record<string, unknown>): string | null {
  return extrairIsoOpcional(item, ['slotFim', 'slot_fim'])
}

function extrairTempoTotalEstimadoSegundos(item: Record<string, unknown>): number | null {
  const raw = item.tempoTotalEstimadoSegundos ?? item.tempo_total_estimado_segundos
  if (raw == null) return null
  const n = typeof raw === 'number' ? raw : Number(raw)
  return Number.isFinite(n) ? n : null
}

function extrairFluxoPagamentoEntrega(item: Record<string, unknown>): FluxoPagamentoEntrega | null {
  const direct = item.fluxoPagamentoEntrega ?? item.fluxo_pagamento_entrega
  if (direct === 'cobrar_entregador' || direct === 'ja_pago') return direct
  if (Array.isArray(item.cobrancas)) {
    const totalFaltaPagar = Number(item.totalFaltaPagar ?? item.total_falta_pagar ?? 0)
    return derivarFluxoPagamentoEntregaDeliverySummary(
      totalFaltaPagar,
      item.cobrancas as Parameters<typeof derivarFluxoPagamentoEntregaDeliverySummary>[1]
    )
  }
  return null
}

function extrairCobrancasDelivery(item: Record<string, unknown>): CobrancaKanbanDeliveryResumo[] | undefined {
  const raw = item.cobrancas
  if (!Array.isArray(raw) || raw.length === 0) return undefined

  const lista: CobrancaKanbanDeliveryResumo[] = []
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const o = entry as Record<string, unknown>
    const meioPagamentoId = String(o.meioPagamentoId ?? o.meio_pagamento_id ?? '').trim()
    if (!meioPagamentoId) continue
    const status = String(o.status ?? '').trim().toLowerCase()
    const momentoCobranca = String(o.momentoCobranca ?? o.momento_cobranca ?? '').trim()
    lista.push({
      meioPagamentoId,
      status,
      ...(momentoCobranca ? { momentoCobranca } : {}),
    })
  }

  return lista.length > 0 ? lista : undefined
}

function extrairEntregadorDelivery(
  item: Record<string, unknown>
): EntregadorKanbanDeliveryResumo | null {
  const raw = item.entregador
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const id = String(o.id ?? '').trim()
  if (!id) return null
  return {
    id,
    nome: o.nome != null ? String(o.nome) : null,
    telefone: o.telefone != null ? String(o.telefone) : null,
  }
}

function extrairContextoEntregaDelivery(
  item: Record<string, unknown>
): ContextoEntregaDeliveryApi | null {
  const raw = item.contextoEntrega
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  return raw as ContextoEntregaDeliveryApi
}

function extrairStatusFinanceiro(item: Record<string, unknown>): string | null {
  const direct = item.statusFinanceiro ?? item.status_financeiro
  if (direct != null && String(direct).trim() !== '') {
    return String(direct).trim().toLowerCase()
  }

  const totalFaltaPagar = Number(item.totalFaltaPagar ?? item.total_falta_pagar)
  if (Number.isFinite(totalFaltaPagar)) {
    return totalFaltaPagar <= 0 ? 'pago' : 'pendente'
  }

  const pagamento =
    item.pagamento && typeof item.pagamento === 'object'
      ? (item.pagamento as Record<string, unknown>)
      : null
  const statusPagamento = String(pagamento?.status ?? '').trim().toLowerCase()
  if (statusPagamento) return statusPagamento

  return null
}

/** Coluna do Kanban balcão resolvida no backend (`GET /vendas/unificado`). */
export type EtapaKanbanBalcao = ColunaKanbanFiscalId

function extrairEtapaKanbanBalcao(item: Record<string, unknown>): EtapaKanbanBalcao | null {
  const raw = item.etapaKanbanBalcao ?? item.etapa_kanban_balcao
  if (raw == null || String(raw).trim() === '') return null
  const s = String(raw).trim().toUpperCase()
  if (
    s === 'FINALIZADAS' ||
    s === 'PENDENTE_EMISSAO' ||
    s === 'COM_FISCAL' ||
    s === 'REJEITADAS'
  ) {
    return s
  }
  return null
}

export type OrigemVendaUnificada = 'PDV' | 'GESTOR' | 'JIFFY_DELIVERY' | 'AIQFOME' | 'IFOOD'

export type TipoEntregaUnificada = 'entrega' | 'retirada'

function normalizarOrigemUnificado(raw: unknown): OrigemVendaUnificada | null {
  const s = canonicalizarAliasOrigemApi(raw)
  if (s === 'IFOOD') return 'IFOOD'
  if (s === 'PDV' || s === 'GESTOR' || s === 'JIFFY_DELIVERY' || s === 'AIQFOME') {
    return s
  }
  return null
}

function extrairTipoEntregaUnificado(item: Record<string, unknown>): TipoEntregaUnificada | null {
  const candidatos = [
    item.tipoEntrega,
    item.tipo_entrega,
    item.tipoAtendimento,
    item.tipo_atendimento,
    item.modalidadeEntrega,
    item.modalidade_entrega,
  ]
  for (const raw of candidatos) {
    const s = String(raw ?? '')
      .trim()
      .toLowerCase()
    if (s === 'entrega' || s === 'retirada') return s
  }
  return null
}

/** Resolve tabelaOrigem do unificado; se ausente/ambíguo, deriva da origem. */
function normalizarTabelaOrigemUnificado(
  item: Record<string, unknown>
): VendaUnificadaDTO['tabelaOrigem'] {
  const raw = String(item.tabelaOrigem ?? item.tabela_origem ?? '')
    .trim()
    .toLowerCase()
  if (raw === 'venda' || raw === 'pdv' || raw === 'operacao_pdv' || raw === 'operacao-pdv') {
    return 'venda'
  }
  if (raw === 'venda_gestor' || raw === 'gestor' || raw === 'venda-gestor') {
    return 'venda_gestor'
  }

  const origem = normalizarOrigemUnificado(item.origem)
  return origem === 'PDV' ? 'venda' : 'venda_gestor'
}

function extrairAbertoPor(item: Record<string, unknown>): VendaUnificadaDTO['abertoPor'] {
  const abertoPor = item.abertoPor as VendaUnificadaDTO['abertoPor'] | null | undefined
  if (abertoPor?.id) {
    return {
      id: String(abertoPor.id),
      nome: String(abertoPor.nome ?? '—'),
    }
  }
  const id = String(item.abertoPorId ?? '').trim()
  return {
    id: id || '—',
    nome: String(item.abertoPorNome ?? '—'),
  }
}

/**
 * DTO unificado para vendas do PDV e do Gestor (TypeScript)
 * Deve corresponder à classe VendaUnificadaDTO do backend
 */
export class VendaUnificadaDTO {
  constructor(
    public readonly id: string,
    public readonly numeroVenda: number,
    public readonly codigoVenda: string,
    public readonly tipoVenda: string | null,
    public readonly origem: OrigemVendaUnificada | null,
    public readonly tabelaOrigem: 'venda' | 'venda_gestor',
    public readonly valorFinal: number,
    public readonly totalDesconto: number,
    public readonly totalAcrescimo: number,
    public readonly dataCriacao: string,
    public readonly dataFinalizacao: string | null,
    public readonly dataCancelamento: string | null,
    public readonly cliente: {
      id: string
      nome: string
      cpfCnpj?: string
      telefone?: string | null
    } | null,
    public readonly solicitarEmissaoFiscal: boolean,
    public readonly statusFiscal: StatusFiscalVendaValor | null,
    public readonly documentoFiscalId: string | null,
    public readonly abertoPor: {
      id: string
      nome: string
    },
    /** PDV mesa: número exibido no ícone do card (GET unificado). */
    public readonly numeroMesa?: string | number | null,
    public readonly numeroFiscal?: number | null,
    public readonly serieFiscal?: string | null,
    public readonly dataEmissaoFiscal?: string | null,
    public readonly tipoDocFiscal?: 'NFE' | 'NFCE' | null,
    /** Modelo SEFAZ (55 NF-e, 65 NFC-e) quando a API envia explícito */
    public readonly modelo?: 55 | 65 | null,
    public readonly retornoSefaz?: string | null,
    /** Etapa da logística (entrega Gestor); opcional até o backend expor no unificado. */
    public readonly statusEtapaOperacional?: string | null,
    /** Última modificação na venda (útil para “quando entrou na etapa” quando a API atualiza ao transicionar). */
    public readonly dataUltimaModificacao?: string | null,
    /** Gestor: pendente | parcial | pago | cancelado; PDV costuma vir null. */
    public readonly statusFinanceiro?: string | null,
    /** Observações do pedido (GET unificado — array de strings). */
    public readonly observacoes?: string[],
    /** Delivery Kanban: previsão de entrega/retirada (ISO). */
    public readonly previsaoEntregaEm?: string | null,
    /** Delivery Kanban: tempo estimado em segundos (fallback se sem `previsaoEntregaEm`). */
    public readonly tempoTotalEstimadoSegundos?: number | null,
    /** Delivery Kanban: antecipado vs cobrar na entrega/retirada. */
    public readonly fluxoPagamentoEntrega?: FluxoPagamentoEntrega | null,
    /** Delivery Kanban: cobranças da listagem (meio de pagamento por id). */
    public readonly cobrancasDelivery?: CobrancaKanbanDeliveryResumo[],
    /** Delivery Kanban: entregador vinculado (summary). */
    public readonly entregador?: EntregadorKanbanDeliveryResumo | null,
    /** Delivery Kanban: contexto de entrega com endereço (summary). */
    public readonly contextoEntrega?: ContextoEntregaDeliveryApi | null,
    /** Kanban balcão: coluna resolvida no backend (source of truth). */
    public readonly etapaKanbanBalcao?: EtapaKanbanBalcao | null,
    /** Delivery: `entrega` | `retirada`. Não substitui `tipoVenda`. */
    public readonly tipoEntrega?: TipoEntregaUnificada | null,
    /** Delivery: quando entrou em Em preparo (transição persistida). */
    public readonly dataInicioPreparo?: string | null,
    /** Delivery: quando ficou Pronto (transição persistida). */
    public readonly dataFinalizacaoPreparo?: string | null,
    /** Agendamento — `true` quando o pedido tem horário futuro marcado (`modoTempo=agendado`). */
    public readonly pedidoAgendado?: boolean,
    /** Agendamento — início da janela (ISO). */
    public readonly slotInicio?: string | null,
    /** Agendamento — fim da janela (ISO). */
    public readonly slotFim?: string | null
  ) {}

  private possuiDocumentoFiscal(): boolean {
    return !!this.documentoFiscalId || !!this.numeroFiscal
  }

  isPendenteEmissao(): boolean {
    // Vendas GESTOR: pendentes apenas quando foram marcadas para emissão (solicitarEmissaoFiscal), igual ao PDV
    // Vendas PDV: pendentes apenas se foram marcadas para emissão
    if (this.isCancelada()) return false
    if (StatusFiscalVenda.tryParse(this.statusFiscal)?.isInutilizada()) return false

    if (this.isVendaGestor()) {
      return !!this.solicitarEmissaoFiscal && !StatusFiscalVenda.tryParse(this.statusFiscal)?.isEmitida()
    }

    return this.solicitarEmissaoFiscal && !StatusFiscalVenda.tryParse(this.statusFiscal)?.isEmitida()
  }

  temNFeEmitida(): boolean {
    const fiscal = StatusFiscalVenda.tryParse(this.statusFiscal)
    if (fiscal?.temDocumentoAutorizadoOuCancelado() && this.possuiDocumentoFiscal()) return true
    return Boolean(String(this.dataEmissaoFiscal ?? '').trim()) && this.possuiDocumentoFiscal()
  }

  isVendaPdv(): boolean {
    return this.tabelaOrigem === 'venda'
  }

  isVendaGestor(): boolean {
    return this.tabelaOrigem === 'venda_gestor'
  }

  isDelivery(): boolean {
    return String(this.tipoVenda ?? '')
      .trim()
      .toLowerCase() === 'delivery'
  }

  /** Atendimento logístico: só `tipoEntrega` do contrato. */
  tipoAtendimento(): TipoEntregaUnificada | null {
    if (this.tipoEntrega === 'entrega' || this.tipoEntrega === 'retirada') {
      return this.tipoEntrega
    }
    return null
  }

  /** Venda cancelada: por dataCancelamento ou por statusFiscal CANCELADA (API pode não enviar dataCancelamento) */
  isCancelada(): boolean {
    return !!this.dataCancelamento || (StatusFiscalVenda.tryParse(this.statusFiscal)?.isCancelada() ?? false)
  }

  /** Pedido do módulo delivery (`tipoVenda=delivery`) no Kanban operacional. */
  isPedidoEntregaGestor(): boolean {
    if (this.isCancelada()) return false
    return isPedidoEntregaKanban(this.tabelaOrigem, this.tipoVenda)
  }

  /** Delivery gestor ainda sem pagamento quitado (bloqueia finalizar no Kanban). */
  precisaConfirmarPagamentoParaFinalizar(): boolean {
    if (!this.isPedidoEntregaGestor()) return false
    const status = String(this.statusFinanceiro ?? '')
      .trim()
      .toLowerCase()
    return status === 'pendente' || status === 'parcial'
  }

  /**
   * Delivery em curso: coluna operacional.
   * Terminal ou etapa ausente: não inventa NOVOS_PEDIDOS — segue a máquina fiscal.
   */
  private resolverEtapaKanbanOperacionalEntrega(): string | null {
    const etapa = EtapaOperacionalDelivery.tryParse(this.statusEtapaOperacional)
    if (etapa?.aindaOperacional()) {
      return etapa.colunaKanbanOperacional()
    }
    return null
  }

  /**
   * Espelha `ResolverColunaKanbanBalcao` quando o backend não enviou a coluna.
   * Venda aberta sem fiscal → string vazia (fora do quadro).
   */
  private projetarColunaKanbanBalcao(): string {
    if (this.etapaKanbanBalcao) return this.etapaKanbanBalcao
    const fiscal = StatusFiscalVenda.tryParse(this.statusFiscal)
    if (fiscal?.isRejeitada()) return 'REJEITADAS'
    if (fiscal) return fiscal.colunaKanbanFiscal()
    if (this.isPendenteEmissao()) return 'PENDENTE_EMISSAO'
    if (this.dataFinalizacao) return 'FINALIZADAS'
    return ''
  }

  getEtapaKanban(): string {
    if (this.isPedidoEntregaGestor()) {
      const colunaOp = this.resolverEtapaKanbanOperacionalEntrega()
      if (colunaOp !== null) return colunaOp
    }

    return this.projetarColunaKanbanBalcao()
  }
}

/** Normaliza `modelo` numérico da API para 55 | 65 | null */
function parseModeloFiscalApi(raw: unknown): 55 | 65 | null {
  const n = typeof raw === 'number' ? raw : Number(raw)
  if (n === 55 || n === 65) return n as 55 | 65
  return null
}

/**
 * Modelo para POST emitir-nota quando já houve tentativa (ex.: REJEITADA sem documentoId).
 * Prioriza `modelo` vindo da API; senão infere de `tipoDocFiscal` (NFE → 55, NFCE → 65).
 */
export function resolveModeloParaEmitirNota(v: VendaUnificadaDTO): 55 | 65 | null {
  if (v.modelo === 55 || v.modelo === 65) return v.modelo
  if (v.tipoDocFiscal === 'NFE') return 55
  if (v.tipoDocFiscal === 'NFCE') return 65
  return null
}

/**
 * Parâmetros alinhados ao contrato do backend GET /vendas/unificado:
 * - origem (PDV | GESTOR | JIFFY_DELIVERY | AIQFOME | IFOOD) — canal de criação real
 * - tipo (PDV | GESTOR | DELIVERY) — canal de negócio unificado
 * - periodoInicial, periodoFinal (filtro por dataCriacao)
 * - dataFinalizacaoInicio, dataFinalizacaoFim
 * - q (busca no servidor — pesquisa em todo o dataset, não só itens já carregados)
 */
export interface VendasUnificadasQueryParams {
  origem?: 'PDV' | 'GESTOR' | 'JIFFY_DELIVERY' | 'AIQFOME' | 'IFOOD'
  /** Canal unificado (`tipo` na API). Não confundir com `origem`. */
  tipo?: 'PDV' | 'GESTOR' | 'DELIVERY'
  /** Filtro operacional do modo delivery (entrega/retirada). */
  tipoEntrega?: 'entrega' | 'retirada'
  /** `balcao` | `mesa` | `delivery` — quando o backend aceitar na listagem unificada. */
  tipoVenda?: string
  /** Kanban balcão: filtra server-side por coluna fiscal. */
  colunaKanban?: EtapaKanbanBalcao
  statusFiscal?: string
  periodoInicial?: string
  periodoFinal?: string
  dataCriacaoInicial?: string // ISO (filtro por data de criação)
  dataCriacaoFinal?: string
  dataFinalizacaoInicio?: string // ISO date string
  dataFinalizacaoFim?: string // ISO date string
  terminalId?: string
  q?: string // termo de busca
}

/** Resposta do backend: PaginationResult<VendaUnificadaDTO> */
export interface VendasUnificadasResponse {
  count: number
  page: number
  limit: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
  items: VendaUnificadaDTO[]
}

/** Tamanho de cada página no Kanban (Pedidos de Clientes). */
export const VENDAS_UNIFICADAS_KANBAN_PAGE_SIZE = 50

export interface VendasUnificadasInfiniteOptions {
  /** Polling leve enquanto o Kanban está aberto (ex.: 60_000). */
  refetchIntervalMs?: number | false
  refetchOnWindowFocus?: boolean
  enabled?: boolean
}

/** Converte um item bruto da API em DTO (reutilizado em cada página). */
export function mapItemJsonParaVendaUnificadaDTO(v: Record<string, unknown>): VendaUnificadaDTO {
  return new VendaUnificadaDTO(
    String(v.id ?? ''),
    (v.numeroVenda as number) ?? 0,
    String(v.codigoVenda ?? ''),
    (v.tipoVenda as string | null) ?? null,
    normalizarOrigemUnificado(v.origem),
    normalizarTabelaOrigemUnificado(v),
    (v.valorFinal as number) ?? 0,
    (v.totalDesconto as number) ?? 0,
    (v.totalAcrescimo as number) ?? 0,
    String(v.dataCriacao ?? ''),
    (v.dataFinalizacao ?? null) as string | null,
    (v.dataCancelamento ?? null) as string | null,
    (v.cliente as VendaUnificadaDTO['cliente']) ?? null,
    parseSolicitarEmissaoFiscal(v.solicitarEmissaoFiscal),
    normalizarStatusFiscalUnificado(v),
    (v.documentoFiscalId ?? null) as string | null,
    extrairAbertoPor(v),
    extrairNumeroMesa(v),
    v.numeroFiscal as number | null | undefined,
    v.serieFiscal as string | null | undefined,
    (v.dataEmissaoFiscal as string | null | undefined) ??
      (resumoFiscalRecord(v)?.dataEmissao as string | null | undefined),
    v.tipoDocFiscal as VendaUnificadaDTO['tipoDocFiscal'],
    parseModeloFiscalApi(v.modelo),
    extrairRetornoSefaz(v),
    extrairStatusEtapaOperacional(v),
    extrairDataUltimaModificacao(v),
    extrairStatusFinanceiro(v),
    extrairObservacoesArray(v),
    extrairPrevisaoEntregaEm(v),
    extrairTempoTotalEstimadoSegundos(v),
    extrairFluxoPagamentoEntrega(v),
    extrairCobrancasDelivery(v),
    extrairEntregadorDelivery(v),
    extrairContextoEntregaDelivery(v),
    extrairEtapaKanbanBalcao(v),
    extrairTipoEntregaUnificado(v),
    extrairDataInicioPreparo(v),
    extrairDataFinalizacaoPreparo(v),
    extrairPedidoAgendado(v),
    extrairSlotInicio(v),
    extrairSlotFim(v)
  )
}

/**
 * Converte linha do GET /operacao-pdv/vendas (summary PDV) para o DTO do Kanban fiscal.
 * Campos fiscais extras (resumoFiscal, solicitarEmissaoFiscal) são preservados quando a API envia.
 */
export function mapVendaPdvJsonParaVendaUnificadaDTO(v: Record<string, unknown>): VendaUnificadaDTO {
  const clienteId = v.clienteId as string | null | undefined
  const clienteObj = v.cliente as VendaUnificadaDTO['cliente'] | null | undefined
  const abertoPorObj = v.abertoPor as VendaUnificadaDTO['abertoPor'] | null | undefined
  const abertoPorId = String(v.abertoPorId ?? abertoPorObj?.id ?? '')

  const unified: Record<string, unknown> = {
    ...v,
    origem: 'PDV',
    tabelaOrigem: 'venda',
    totalDesconto: (v.totalDesconto ?? 0) as number,
    totalAcrescimo: (v.totalAcrescimo ?? 0) as number,
    dataCriacao: v.dataCriacao as string,
    dataFinalizacao: (v.dataFinalizacao ?? null) as string | null,
    dataCancelamento: (v.dataCancelamento ?? null) as string | null,
    cliente:
      clienteObj ??
      (clienteId
        ? {
            id: clienteId,
            nome: String(v.identificacao ?? v.clienteNome ?? 'Cliente'),
          }
        : null),
    abertoPor: abertoPorObj ?? { id: abertoPorId, nome: String(v.abertoPorNome ?? '—') },
  }

  return mapItemJsonParaVendaUnificadaDTO(unified)
}

export function montarSearchParamsVendasUnificadas(
  params: VendasUnificadasQueryParams,
  offset: number,
  limit: number
): URLSearchParams {
  const searchParams = new URLSearchParams()
  if (params.origem) searchParams.append('origem', params.origem)
  if (params.tipo) searchParams.append('tipo', params.tipo)
  if (params.tipoEntrega) searchParams.append('tipoEntrega', params.tipoEntrega)
  if (params.tipoVenda?.trim()) searchParams.append('tipoVenda', params.tipoVenda.trim().toLowerCase())
  if (params.colunaKanban) searchParams.append('colunaKanban', params.colunaKanban)
  if (params.terminalId?.trim()) searchParams.append('terminalId', params.terminalId.trim())
  if (params.statusFiscal) searchParams.append('statusFiscal', params.statusFiscal)
  const periodoInicial = params.periodoInicial ?? params.dataCriacaoInicial
  const periodoFinal = params.periodoFinal ?? params.dataCriacaoFinal
  if (periodoInicial) searchParams.append('periodoInicial', periodoInicial)
  if (periodoFinal) searchParams.append('periodoFinal', periodoFinal)
  if (params.dataFinalizacaoInicio)
    searchParams.append('dataFinalizacaoInicio', params.dataFinalizacaoInicio)
  if (params.dataFinalizacaoFim)
    searchParams.append('dataFinalizacaoFim', params.dataFinalizacaoFim)
  if (params.q?.trim()) {
    const q = params.q.trim().replace(/^#+/, '').trim()
    if (q) searchParams.append('q', q)
  }
  searchParams.append('offset', String(offset))
  searchParams.append('limit', String(limit))
  return searchParams
}
