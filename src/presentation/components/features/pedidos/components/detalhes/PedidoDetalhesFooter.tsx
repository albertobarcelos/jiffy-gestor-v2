'use client'

import { Button } from '@/src/presentation/components/ui/button'
import {
  footerBarErrorBarSx,
  footerBarPrimaryMutedSx,
  footerBarPrimaryTint10BarSx,
  footerSavePrimaryBarSx,
  RAIO_PAINEL_RODAPE,
} from '@/src/presentation/components/ui/jiffy-side-panel-modal'
import { MdArrowBack, MdArrowForward, MdCancel } from 'react-icons/md'
import { resolverModoTaxaEntregaOverride } from '@/src/shared/constants/taxaEntregaPedido'
import {
  mensagemBloqueioForaDaCobertura,
  mensagemBloqueioTaxaAutomatica,
} from '@/src/domain/policies/pedido/cotacaoEntregaPolicy'
import { enderecoTemGeolocalizacao } from '@/src/shared/utils/geolocalizacaoEnderecoShared'
import { useNovoPedidoDetalheContext } from '../../context/NovoPedidoDetalheContext'
import { useNovoPedidoFormContext } from '../../context/NovoPedidoFormContext'
import { useNovoPedidoUIContext } from '../../context/NovoPedidoUIContext'

const FOOTER_BTN_CLASS =
  'h-12 min-h-12 w-full px-0.5 text-[11px] font-semibold leading-tight shadow-none sm:px-2 sm:text-sm sm:leading-normal'

const FOOTER_TIPOGRAFIA_SX = {
  fontSize: { xs: '11px', sm: '14px' },
  lineHeight: { xs: 1.15, sm: 1.5 },
  px: { xs: 0.5, sm: 1 },
} as const

export interface PedidoDetalhesFooterProps {
  createPending: boolean
  canSubmit: () => boolean
  onSubmit: () => void
  onNextStep: () => void
  onPreviousStep: () => void
  onClose: () => void
  onSuccess: () => void
  podeExibirCancelarVendaGestor: boolean
  podeExibirCancelarPedidoDeliveryOperacional: boolean
  podeExibirCancelarNotaFiscal: boolean
  isSavingPagamentoEntrega: boolean
  onSalvarPagamentoEntrega: () => void
}

export function PedidoDetalhesFooter({
  createPending,
  canSubmit,
  onSubmit,
  onNextStep,
  onPreviousStep,
  onClose,
  onSuccess,
  podeExibirCancelarVendaGestor,
  podeExibirCancelarPedidoDeliveryOperacional,
  podeExibirCancelarNotaFiscal,
  isSavingPagamentoEntrega,
  onSalvarPagamentoEntrega,
}: PedidoDetalhesFooterProps) {
  const {
    modoVisualizacao,
    isLoadingVenda,
    abaDetalhesPedido,
    podeAjustarPagamentoEntregaEmAberto,
    ajustandoPagamentoAposEdicaoItens,
    cancelarVendaGestor,
    cancelarNotaFiscalVendaPdv,
    cancelarNotaFiscalVendaGestor,
    transicaoPedidoDelivery,
    setTipoCancelamentoSelecionado,
  } = useNovoPedidoDetalheContext()
  const {
    pagamentos,
    pedidoComEntrega,
    taxaEntregaId,
    enderecoEntregaCoberturaStatus,
    moradaEntregaSelecionada,
  } = useNovoPedidoFormContext()
  const { currentStep, setModalCancelarVendaOpen, handleClose } = useNovoPedidoUIContext()

  /** Detalhes: rodapé só após a venda carregar (evita Fechar sozinho → Cancelar venda + Fechar). */
  if (modoVisualizacao && (isLoadingVenda || currentStep !== 4)) {
    return null
  }

  if (currentStep === 4) {
    type ChaveRodape4 = 'cancelVenda' | 'cancelNota' | 'salvarCobranca' | 'fechar'
    const chaves: ChaveRodape4[] = []
    if (podeExibirCancelarVendaGestor || podeExibirCancelarPedidoDeliveryOperacional) {
      chaves.push('cancelVenda')
    }
    if (podeExibirCancelarNotaFiscal) chaves.push('cancelNota')
    if (podeAjustarPagamentoEntregaEmAberto && abaDetalhesPedido === 'pagamentos') {
      if (!ajustandoPagamentoAposEdicaoItens) chaves.push('fechar')
      chaves.push('salvarCobranca')
    } else if (ajustandoPagamentoAposEdicaoItens) {
      chaves.push('salvarCobranca')
    } else {
      chaves.push('fechar')
    }
    const n = chaves.length

    return (
      <div className="shrink-0 bg-white">
        <div
          className="grid w-full"
          style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
        >
          {chaves.map((key, i) => (
            <div
              key={key}
              className={`flex min-h-12 ${i < n - 1 ? 'min-w-0 border-r border-gray-200' : 'min-w-0'}`}
            >
              {key === 'cancelVenda' ? (
                <Button
                  type="button"
                  variant="contained"
                  color="error"
                  disabled={
                    cancelarVendaGestor.isPending ||
                    transicaoPedidoDelivery.isPending ||
                    cancelarNotaFiscalVendaPdv.isPending ||
                    cancelarNotaFiscalVendaGestor.isPending
                  }
                  onClick={() => {
                    setTipoCancelamentoSelecionado(
                      podeExibirCancelarPedidoDeliveryOperacional ? 'pedido_delivery' : 'venda'
                    )
                    setModalCancelarVendaOpen(true)
                  }}
                  className={FOOTER_BTN_CLASS}
                  sx={{
                    ...footerBarErrorBarSx(i === 0),
                    ...FOOTER_TIPOGRAFIA_SX,
                    ...(i === n - 1 ? { borderBottomRightRadius: RAIO_PAINEL_RODAPE } : {}),
                  }}
                  fullWidth
                >
                  {podeExibirCancelarPedidoDeliveryOperacional ? 'Cancelar pedido' : 'Cancelar venda'}
                </Button>
              ) : null}
              {key === 'cancelNota' ? (
                <Button
                  type="button"
                  variant="contained"
                  color="error"
                  disabled={
                    cancelarVendaGestor.isPending ||
                    cancelarNotaFiscalVendaPdv.isPending ||
                    cancelarNotaFiscalVendaGestor.isPending
                  }
                  onClick={() => {
                    setTipoCancelamentoSelecionado('nota')
                    setModalCancelarVendaOpen(true)
                  }}
                  className={FOOTER_BTN_CLASS}
                  sx={{
                    ...footerBarErrorBarSx(i === 0),
                    ...FOOTER_TIPOGRAFIA_SX,
                    ...(i === n - 1 ? { borderBottomRightRadius: RAIO_PAINEL_RODAPE } : {}),
                  }}
                  fullWidth
                >
                  Cancelar NF-e
                </Button>
              ) : null}
              {key === 'salvarCobranca' ? (
                <Button
                  type="button"
                  variant="contained"
                  disabled={isSavingPagamentoEntrega || pagamentos.length === 0}
                  onClick={onSalvarPagamentoEntrega}
                  className={FOOTER_BTN_CLASS}
                  sx={{
                    ...footerSavePrimaryBarSx(i === 0),
                    ...FOOTER_TIPOGRAFIA_SX,
                    ...(i === n - 1 ? { borderBottomRightRadius: RAIO_PAINEL_RODAPE } : {}),
                  }}
                  fullWidth
                >
                  {isSavingPagamentoEntrega ? 'Salvando...' : 'Salvar cobrança'}
                </Button>
              ) : null}
              {key === 'fechar' ? (
                <Button
                  type="button"
                  variant="outlined"
                  color="inherit"
                  onClick={() => {
                    onSuccess()
                    handleClose()
                  }}
                  className={FOOTER_BTN_CLASS}
                  sx={{
                    ...footerBarPrimaryTint10BarSx(i === 0),
                    ...FOOTER_TIPOGRAFIA_SX,
                    ...(i === n - 1 ? { borderBottomRightRadius: RAIO_PAINEL_RODAPE } : {}),
                  }}
                  fullWidth
                >
                  Fechar
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    )
  }

  const showVoltar = currentStep > 1
  const geoEnderecoSelecionado = Boolean(
    moradaEntregaSelecionada?.endereco &&
      enderecoTemGeolocalizacao(moradaEntregaSelecionada.endereco)
  )
  const mensagemBloqueioTaxa =
    currentStep === 2
      ? (mensagemBloqueioForaDaCobertura({
          pedidoComEntrega,
          enderecoEntregaCoberturaStatus,
        }) ??
        mensagemBloqueioTaxaAutomatica({
          pedidoComEntrega,
          taxaEntregaOverride: resolverModoTaxaEntregaOverride(taxaEntregaId),
          enderecoEntregaCoberturaStatus,
          enderecoEntregaTemGeo: geoEnderecoSelecionado,
        }))
      : null

  return (
    <div className="shrink-0 bg-white">
      <div
        className="grid w-full"
        style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}
      >
        <div className="min-w-0 border-r border-gray-200">
          <Button
            type="button"
            variant="outlined"
            color={showVoltar ? 'inherit' : 'error'}
            onClick={showVoltar ? onPreviousStep : handleClose}
            fullWidth
            className={FOOTER_BTN_CLASS}
            sx={
              showVoltar ?
                { ...footerBarPrimaryMutedSx(true), ...FOOTER_TIPOGRAFIA_SX }
              : {
                  ...FOOTER_TIPOGRAFIA_SX,
                  borderRadius: 0,
                  borderBottomLeftRadius: RAIO_PAINEL_RODAPE,
                  boxShadow: 'none',
                  border: 'none',
                  backgroundColor: '#fecaca',
                  '&.MuiButton-outlinedError': {
                    backgroundColor: '#fecaca',
                  },
                }
            }
          >
            <span className="inline-flex w-full items-center justify-center gap-1.5">
              {showVoltar ?
                <>
                  <MdArrowBack className="h-5 w-5 shrink-0" aria-hidden />
                  Voltar
                </>
              : <>
                  <MdCancel className="h-5 w-5 shrink-0" aria-hidden />
                  Cancelar
                </>
              }
            </span>
          </Button>
        </div>

        <div className="min-w-0">
          {currentStep < 3 ? (
            <Button
              type="button"
              variant="contained"
              color="primary"
              title={mensagemBloqueioTaxa ?? undefined}
              onClick={onNextStep}
              fullWidth
              className={`${FOOTER_BTN_CLASS}${mensagemBloqueioTaxa ? ' opacity-60' : ''}`}
              sx={{
                ...footerSavePrimaryBarSx(false),
                ...FOOTER_TIPOGRAFIA_SX,
                borderBottomRightRadius: RAIO_PAINEL_RODAPE,
              }}
            >
              <span className="inline-flex w-full items-center justify-center gap-1.5">
                Próximo
                <MdArrowForward className="h-5 w-5 shrink-0" aria-hidden />
              </span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="contained"
              color="primary"
              disabled={createPending}
              onClick={() => {
                if (createPending) return
                void onSubmit()
              }}
              fullWidth
              className={`${FOOTER_BTN_CLASS}${!createPending && !canSubmit() ? ' opacity-60' : ''}`}
              sx={{
                ...footerSavePrimaryBarSx(false),
                ...FOOTER_TIPOGRAFIA_SX,
                borderBottomRightRadius: RAIO_PAINEL_RODAPE,
              }}
            >
              {createPending ? 'Salvando...' : 'Finalizar pedido'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
