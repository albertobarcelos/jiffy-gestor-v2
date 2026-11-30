import type {
  PagamentoSelecionado,
  ProdutoSelecionado,
  StatusVenda,
} from '@/src/domain/types/pedido'
import type {
  FluxoPagamentoEntrega,
  MoradaEntregaSelecionada,
  OrigemVenda,
  TipoAtendimentoDelivery,
} from '@/src/domain/types/vendaDetalhe'

/** `imediato` = o quanto antes; `agendado` = janela futura (`slotInicioDelivery`/`slotFimDelivery`). */
export type ModoTempoEntregaDelivery = 'imediato' | 'agendado'

export interface CriarVendaGestorInputDTO {
  tipoInicioPedido: 'balcao' | 'delivery'
  origem: OrigemVenda
  status: StatusVenda
  produtos: ProdutoSelecionado[]
  pagamentos: PagamentoSelecionado[]
  totalProdutos: number
  totalPagamentos: number
  totalPagamentosLancados: number
  clienteId?: string
  clienteEntregaVinculado?: { id: string; nome: string } | null
  tipoAtendimentoDelivery: TipoAtendimentoDelivery
  tempoPrevistoMinutos: number
  /** Agendamento de pedido delivery (padrão `imediato` quando a loja não usa agendamento). */
  modoTempoDelivery?: ModoTempoEntregaDelivery
  /** ISO — obrigatório quando `modoTempoDelivery === 'agendado'`. */
  slotInicioDelivery?: string | null
  slotFimDelivery?: string | null
  pedidoComEntrega: boolean
  taxaEntregaSelecionada?: { getId(): string } | null
  /**
   * Seleção do wizard: vazio = automática (backend calcula), `__sem_taxa__` = 0,
   * senão taxa do catálogo (`valorTaxaEntrega` no POST).
   */
  taxaEntregaId?: string | null
  /** Prévia da cotação; o create automático ainda omite o campo. */
  taxaEntregaCoberturaValor?: number | null
  valorTaxaEntrega: number
  moradaEntregaSelecionada?: MoradaEntregaSelecionada | null
  entregaComCobrancaPeloEntregador: boolean
  valorRecebido: string
  trocoLancamento: number
  statusPagamentoPedido: 'pendente' | 'parcial' | 'pago'
  valorAPagar: number
  meiosPagamento: Array<{ getId(): string; getNome(): string }>
  nomesMeiosPagamentoPedido: Record<string, string>
  observacaoPedido?: string
  /**
   * Estação deste PC (`gestor-estacao-impressao-id`).
   * Obrigatória no create de balcão — resolvida no submit.
   */
  estacaoId?: string
}

export type { CriarVendaGestorApiRequest as CriarVendaGestorPayload } from '@/src/application/dto/api/vendaGestorApi'

export interface CriarVendaGestorResultDTO {
  payload: import('@/src/application/dto/api/vendaGestorApi').CriarVendaGestorApiRequest
}
