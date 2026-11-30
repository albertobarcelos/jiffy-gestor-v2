'use client'

import { useState } from 'react'
import type { MoradaTelefone } from '@/src/domain/types/moradaEntrega'
import type { ProdutosTabsModalState } from '@/src/presentation/components/features/produtos/ProdutosTabsModal'
import { statusPadraoNovoPedido } from '@/src/domain/services/pedido/RegrasStatusPedido'
import type {
  FluxoPagamentoEntrega,
  OrigemVenda,
  PagamentoSelecionado,
  ProdutoSelecionado,
  StatusVenda,
  TipoAtendimentoDelivery,
} from '../../types'
import type { ModoTempoEntregaDelivery } from '@/src/application/dto/CriarVendaGestorDTO'
import { useNovoPedidoCatalogo } from '../useNovoPedidoCatalogo'
import { useNovoPedidoDetalhe } from '../useNovoPedidoDetalhe'

export function useNovoPedidoFormState(tipoInicioPedido: 'balcao' | 'delivery') {
  const [origem, setOrigem] = useState<OrigemVenda>('GESTOR')
  const [status, setStatus] = useState<StatusVenda>(() => statusPadraoNovoPedido(tipoInicioPedido))
  const [clienteId, setClienteId] = useState<string>('')
  const [clienteNome, setClienteNome] = useState<string>('')
  const [produtos, setProdutos] = useState<ProdutoSelecionado[]>([])
  const [observacaoPedido, setObservacaoPedido] = useState<string>('')
  const [observacaoNota, setObservacaoNota] = useState<string>('')
  const { catalogoProdutosPorId, setCatalogoProdutosPorId } = useNovoPedidoCatalogo()
  const [pagamentos, setPagamentos] = useState<PagamentoSelecionado[]>([])
  const [meioPagamentoId, setMeioPagamentoId] = useState<string>('')
  const [valorRecebido, setValorRecebido] = useState<string>('')
  const [fluxoPagamentoEntrega, setFluxoPagamentoEntrega] =
    useState<FluxoPagamentoEntrega>('cobrar_entregador')
  const [tipoAtendimentoDelivery, setTipoAtendimentoDelivery] =
    useState<TipoAtendimentoDelivery>('entrega')
  const [grupoSelecionadoId, setGrupoSelecionadoId] = useState<string | null>(null)
  const [buscaProdutoTexto, setBuscaProdutoTexto] = useState<string>('')
  const [seletorClienteOpen, setSeletorClienteOpen] = useState(false)
  /** Incrementado pelo botão Novo Cliente do seletor — abre o mesmo painel de “Cadastrar”. */
  const [abrirCadastroRapidoEntregaPedido, setAbrirCadastroRapidoEntregaPedido] = useState(0)
  const [tooltipGrupoId, setTooltipGrupoId] = useState<string | null>(null)
  const [tooltipPosition, setTooltipPosition] = useState<{ x: number; y: number } | null>(null)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1)
  const [moradaEntregaSelecionada, setMoradaEntregaSelecionada] = useState<MoradaTelefone | null>(
    null
  )
  const [enderecoEntregaCoberturaStatus, setEnderecoEntregaCoberturaStatus] = useState<
    'ok' | 'fora' | 'pendente' | 'indisponivel' | null
  >(null)
  const [enderecoEntregaCoberturaValorTaxa, setEnderecoEntregaCoberturaValorTaxa] = useState<
    number | null
  >(null)
  const [telefoneBuscaEntrega, setTelefoneBuscaEntrega] = useState('')
  const [telefoneBuscadoEntrega, setTelefoneBuscadoEntrega] = useState<string | null>(null)
  const [tempoPrevistoMinutos, setTempoPrevistoMinutos] = useState<number>(45)
  const [modoTempoDelivery, setModoTempoDelivery] = useState<ModoTempoEntregaDelivery>('imediato')
  const [slotInicioDelivery, setSlotInicioDelivery] = useState<string | null>(null)
  const [slotFimDelivery, setSlotFimDelivery] = useState<string | null>(null)
  const [slotLabelDelivery, setSlotLabelDelivery] = useState<string | null>(null)
  const [taxaEntregaId, setTaxaEntregaId] = useState<string>('')
  const [clienteEntregaVinculado, setClienteEntregaVinculado] = useState<{
    id: string
    nome: string
  } | null>(null)
  const [nomeUsuario, setNomeUsuario] = useState<string>('')
  const [isSavingPagamentoEntrega, setIsSavingPagamentoEntrega] = useState(false)
  const [dataVenda, setDataVenda] = useState<string>('')
  const [valorFinalVenda, setValorFinalVenda] = useState<number | null>(null)
  const [dataFinalizacaoCarregada, setDataFinalizacaoCarregada] = useState<string | null>(null)
  const [vendaGestorJaCancelada, setVendaGestorJaCancelada] = useState(false)
  const [modalCancelarVendaOpen, setModalCancelarVendaOpen] = useState(false)
  const [tipoCancelamentoSelecionado, setTipoCancelamentoSelecionado] = useState<
    'venda' | 'nota' | 'pedido_delivery'
  >('venda')
  const [justificativaCancelamento, setJustificativaCancelamento] = useState('')
  const [produtoTabsModalState, setProdutoTabsModalState] = useState<ProdutosTabsModalState>({
    open: false,
    tab: 'produto',
    mode: 'edit',
    produto: undefined,
    initialStepProduto: 0,
  })
  const detalhe = useNovoPedidoDetalhe()
  const [vendaIdCriada, setVendaIdCriada] = useState<string | null>(null)

  return {
    origem,
    setOrigem,
    status,
    setStatus,
    clienteId,
    setClienteId,
    clienteNome,
    setClienteNome,
    produtos,
    setProdutos,
    observacaoPedido,
    setObservacaoPedido,
    observacaoNota,
    setObservacaoNota,
    catalogoProdutosPorId,
    setCatalogoProdutosPorId,
    pagamentos,
    setPagamentos,
    meioPagamentoId,
    setMeioPagamentoId,
    valorRecebido,
    setValorRecebido,
    fluxoPagamentoEntrega,
    setFluxoPagamentoEntrega,
    tipoAtendimentoDelivery,
    setTipoAtendimentoDelivery,
    grupoSelecionadoId,
    setGrupoSelecionadoId,
    buscaProdutoTexto,
    setBuscaProdutoTexto,
    seletorClienteOpen,
    setSeletorClienteOpen,
    abrirCadastroRapidoEntregaPedido,
    setAbrirCadastroRapidoEntregaPedido,
    tooltipGrupoId,
    setTooltipGrupoId,
    tooltipPosition,
    setTooltipPosition,
    currentStep,
    setCurrentStep,
    moradaEntregaSelecionada,
    setMoradaEntregaSelecionada,
    enderecoEntregaCoberturaStatus,
    setEnderecoEntregaCoberturaStatus,
    enderecoEntregaCoberturaValorTaxa,
    setEnderecoEntregaCoberturaValorTaxa,
    telefoneBuscaEntrega,
    setTelefoneBuscaEntrega,
    telefoneBuscadoEntrega,
    setTelefoneBuscadoEntrega,
    tempoPrevistoMinutos,
    setTempoPrevistoMinutos,
    modoTempoDelivery,
    setModoTempoDelivery,
    slotInicioDelivery,
    setSlotInicioDelivery,
    slotFimDelivery,
    setSlotFimDelivery,
    slotLabelDelivery,
    setSlotLabelDelivery,
    taxaEntregaId,
    setTaxaEntregaId,
    clienteEntregaVinculado,
    setClienteEntregaVinculado,
    nomeUsuario,
    setNomeUsuario,
    isSavingPagamentoEntrega,
    setIsSavingPagamentoEntrega,
    dataVenda,
    setDataVenda,
    valorFinalVenda,
    setValorFinalVenda,
    dataFinalizacaoCarregada,
    setDataFinalizacaoCarregada,
    vendaGestorJaCancelada,
    setVendaGestorJaCancelada,
    modalCancelarVendaOpen,
    setModalCancelarVendaOpen,
    tipoCancelamentoSelecionado,
    setTipoCancelamentoSelecionado,
    justificativaCancelamento,
    setJustificativaCancelamento,
    produtoTabsModalState,
    setProdutoTabsModalState,
    vendaIdCriada,
    setVendaIdCriada,
    ...detalhe,
  }
}

export type NovoPedidoFormState = ReturnType<typeof useNovoPedidoFormState>
