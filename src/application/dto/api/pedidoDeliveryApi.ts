import type { EtapaOperacionalDeliveryValor } from '@/src/domain/types/etapaOperacionalDelivery'

/** Contrato alinhado ao Swagger `CreatePedidoDeliveryRequest` / `PedidoDeliveryResponse`. */

export type TipoEntregaDeliveryApi = 'entrega' | 'retirada'

export type MomentoCobrancaDeliveryApi = 'antecipado' | 'na_entrega'

export type EtiquetaEnderecoDeliveryApi = 'casa' | 'trabalho' | 'outro'

export interface EnderecoClientePedidoDeliveryApi {
  etiqueta: EtiquetaEnderecoDeliveryApi
  rua: string
  numero: string
  bairro: string
  cidade?: string | null
  estado?: string | null
  cep?: string
  complemento?: string | null
}

export interface ClientePedidoDeliveryApi {
  telefone: string
  cpf?: string | null
  /** Endereço já cadastrado do cliente delivery (obrigatório quando há 2+ moradas). */
  enderecoIdEntrega?: string | null
  /** Bootstrap: no máximo 1 item quando o cliente ainda não possui endereços. */
  enderecos?: EnderecoClientePedidoDeliveryApi[]
}

export interface EnderecoEntregaSnapshotApi {
  etiqueta: EtiquetaEnderecoDeliveryApi
  rua: string
  numero?: string | null
  bairro?: string | null
  cidade?: string | null
  estado?: string | null
  cep: string
  complemento?: string | null
  codigoCidadeIbge?: string | null
  codigoEstadoIbge?: string | null
}

export interface ContextoEntregaDeliveryApi {
  clienteDeliveryTelefoneRef?: string | null
  enderecoDeliveryIdRef?: string | null
  destinatarioNome?: string | null
  destinatarioTelefone: string
  destinatarioCpf?: string | null
  enderecoEntrega?: EnderecoEntregaSnapshotApi | null
}

/** PATCH pedido — copiar morada salva ou sobrescrever snapshot manualmente. */
export interface UpdatePedidoEnderecoEntregaApi {
  enderecoDeliveryId?: string
  endereco?: EnderecoEntregaSnapshotApi
}

export interface AtualizarPedidoDeliveryApiRequest {
  observacoes?: string[]
  tipoEntrega?: TipoEntregaDeliveryApi
  enderecoEntrega?: UpdatePedidoEnderecoEntregaApi
  taxas?: AtualizarTaxasPedidoDeliveryApi['taxas']
  cobrancas?: AtualizarCobrancasPedidoDeliveryApi['cobrancas']
}

export interface ComplementoProdutoPedidoDeliveryApi {
  complementoId: string
  grupoComplementoId: string
  quantidade: number
  valorUnitario?: number
}

export interface ProdutoPedidoDeliveryApi {
  produtoId: string
  quantidade: number
  /** Preço unitário alterado (produto com `permiteAlterarPreco`). */
  valorUnitario?: number
  tipoDesconto?: 'porcentagem' | 'fixo' | null
  valorDesconto?: number | null
  tipoAcrescimo?: 'porcentagem' | 'fixo' | null
  valorAcrescimo?: number | null
  observacoes?: string[]
  complementos?: ComplementoProdutoPedidoDeliveryApi[]
}

export interface CobrancaPedidoDeliveryApi {
  meioPagamentoId: string
  valor: number
  momentoCobranca: MomentoCobrancaDeliveryApi
  pagamentoEfetivado?: { confirmar: true } | null
}

export interface CancelaCobrancaPedidoDeliveryApi {
  cobrancaId: string
}

export interface ConfirmaCobrancaPedidoDeliveryApi {
  cobrancaId: string
}

export interface AtualizarCobrancasPedidoDeliveryApi {
  cobrancas: {
    add?: CobrancaPedidoDeliveryApi[]
    cancel?: CancelaCobrancaPedidoDeliveryApi[]
    confirm?: ConfirmaCobrancaPedidoDeliveryApi[]
  }
}

export interface TaxaPedidoDeliveryApi {
  taxaId: string
  quantidade?: number
}

/** PATCH pedido — adiciona/remove taxas (remove usa o `taxaId` do catálogo). */
export interface AtualizarTaxasPedidoDeliveryApi {
  taxas: {
    add?: TaxaPedidoDeliveryApi[]
    remove?: string[]
  }
}

/**
 * PATCH atômico para "Salvar Taxa" no Kanban: ajusta a taxa e, quando há cobrança
 * pendente `na_entrega`, reemite a cobrança com o novo valor (cancel + add).
 */
export interface SalvarTaxaPedidoDeliveryApi {
  taxas?: AtualizarTaxasPedidoDeliveryApi['taxas']
  cobrancas?: AtualizarCobrancasPedidoDeliveryApi['cobrancas']
}

export type ModoTempoEntregaApi = 'imediato' | 'agendado'

export interface CriarPedidoDeliveryApiRequest {
  origem: 'GESTOR' | 'JIFFY_DELIVERY'
  tipoEntrega: TipoEntregaDeliveryApi
  cliente: ClientePedidoDeliveryApi
  produtos: ProdutoPedidoDeliveryApi[]
  tipoVenda?: string
  entregadorId?: string | null
  tempoTotalEstimadoSegundos?: number | null
  observacoes?: string[]
  cobrancas?: CobrancaPedidoDeliveryApi[]
  taxas?: TaxaPedidoDeliveryApi[]
  /** Override no create Gestor. Omitir = backend calcula a cobertura. */
  valorTaxaEntrega?: number
  documentoCpfCnpj?: string | null
  /** Agendamento — `agendado` exige `slotInicio` (ISO); omitir = comportamento legado (imediato). */
  modoTempo?: ModoTempoEntregaApi
  slotInicio?: string
  slotFim?: string
}

export interface PedidoDeliveryApiResponse {
  id?: string
  statusDelivery?: string
  numeroVenda?: number
  codigoVenda?: string
  dataUltimaModificacao?: string | null
  dataFinalizacao?: string | null
  contextoEntrega?: ContextoEntregaDeliveryApi | null
  /** Agendamento (venda_delivery). */
  pedidoAgendado?: boolean
  slotInicio?: string | null
  slotFim?: string | null
  previsaoEntregaEm?: string | null
}

export type StatusDeliveryApi = EtapaOperacionalDeliveryValor

export interface TransicaoPedidoDeliveryApiRequest {
  toStatus: StatusDeliveryApi
  motivoCancelamento?: string
}
