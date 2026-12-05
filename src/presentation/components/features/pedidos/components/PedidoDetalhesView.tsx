'use client'

import { Button } from '@/src/presentation/components/ui/button'
import { Label } from '@/src/presentation/components/ui/label'
import { transformarParaReal } from '@/src/shared/utils/formatters'
import { estiloCardMeioPagamento } from '@/src/shared/utils/corFormaPagamentoFiscal'
import { abrirDocumentoFiscalPdf, tipoDocFiscalFromModelo } from '@/src/presentation/utils/abrirDocumentoFiscalPdf'
import { showToast } from '@/src/shared/utils/toast'
import { MdCheck, MdCreditCard, MdDelete, MdTrendingDown, MdTrendingUp } from 'react-icons/md'
import { cn } from '@/src/shared/utils/cn'
// Mantido para uso futuro (pagamento efetivado e depois cancelado):
// import { pagamentoComDestaqueCanceladoDetalhes } from '@/src/domain/services/pedido/RegrasPagamentoPedido'
import { statusFiscalEhEmitida } from '@/src/domain/services/pedido/RegrasFiscaisVenda'
import {
  rotuloUsuarioPagamentoPedido,
  taxaEntregaTemValor,
} from '@/src/application/mappers/PedidoDisplayMapper'
import {
  classificarDivergenciaPagamentoVsTotal,
  divergenciaPagamentoVsTotalPedido,
  type DirecaoDivergenciaPagamento,
} from '@/src/domain/services/pedido/RegrasPagamentoPedido'
import { PedidoDetalhesNotaFiscal } from './PedidoDetalhesNotaFiscal'
import { PedidoDetalhesPagamentos } from './PedidoDetalhesPagamentos'
import { PedidoDetalhesProdutosLista } from './PedidoDetalhesProdutosLista'
import { PedidoDetalhesEntrega } from './PedidoDetalhesEntrega'
import { PedidoDetalhesVisaoUnica } from './PedidoDetalhesVisaoUnica'
import { PedidoDetalhesResumoBalcao } from './PedidoDetalhesResumoBalcao'
import { useNovoPedidoDetalheContext } from '../context/NovoPedidoDetalheContext'
import { useNovoPedidoFormContext } from '../context/NovoPedidoFormContext'
import { useNovoPedidoUIContext } from '../context/NovoPedidoUIContext'
import { deveUsarVisaoUnicaDetalhePedido } from '../utils/detalheVisaoUnica'

function BannerAjustePagamentoAposEdicao({
  direcao,
  diferenca,
}: {
  direcao: DirecaoDivergenciaPagamento
  diferenca: number
}) {
  const conferido = direcao === 'ok'
  const valorAbs = transformarParaReal(Math.abs(diferenca))
  const titulo =
    direcao === 'faltando'
      ? 'O total do pedido aumentou'
      : direcao === 'excedente'
        ? 'O total do pedido diminuiu'
        : 'Valores conferem'
  const detalhe =
    direcao === 'faltando'
      ? 'Inclua a diferença nas formas de pagamento e salve a cobrança.'
      : direcao === 'excedente'
        ? 'Reduza o valor lançado para o novo total e salve a cobrança.'
        : 'Salve a cobrança para concluir o ajuste dos itens.'

  return (
    <div
      role="status"
      className={cn(
        'mb-3 flex items-start gap-3 rounded-xl border p-3',
        conferido ? 'border-emerald-200 bg-emerald-50/80' : 'border-primary/15 bg-primary/[0.04]'
      )}
    >
      <div
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          conferido ? 'bg-emerald-100 text-emerald-700' : 'bg-primary/10 text-primary'
        )}
        aria-hidden
      >
        {direcao === 'faltando' ? (
          <MdTrendingUp className="h-5 w-5" />
        ) : direcao === 'excedente' ? (
          <MdTrendingDown className="h-5 w-5" />
        ) : (
          <MdCheck className="h-5 w-5" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-primary-text">{titulo}</p>
          {!conferido ? (
            <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-white">
              {direcao === 'faltando' ? '+' : '−'} {valorAbs}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-secondary-text">{detalhe}</p>
      </div>
    </div>
  )
}

export function PedidoDetalhesView() {
  const {
    abaDetalhesPedido,
    isLoadingVenda,
    podeAjustarPagamentoEntregaEmAberto,
    ajustandoPagamentoAposEdicaoItens,
    podeExibirAbaNotaFiscal,
    resumoFinanceiroDetalhes,
    resumoFiscal,
    statusFiscalUnificado,
    detalhesEntregaPedido,
    detalhesPedidoMeta,
    tipoInicioPedido,
  } = useNovoPedidoDetalheContext()
  const usarVisaoUnicaDelivery = deveUsarVisaoUnicaDetalhePedido({
    tipoInicioPedido,
    tipoVenda: detalhesPedidoMeta?.tipoVenda,
  })
  const { currentStep } = useNovoPedidoUIContext()
  const {
    adicionarPagamentoPorCard,
    fluxoPagamentoEntrega,
    formatarDataDetalhePedido,
    formatarDataHoraResumoFiscal,
    formatarNumeroComMilhar,
    formatarUsuarioPorId,
    formatarValorRecebido,
    meiosPagamento,
    nomesMeiosPagamentoPedido,
    obterIconeMeioPagamento,
    pagamentoModoCobranca,
    pagamentos,
    pagamentosVisiveisNaAbaDetalhes,
    clienteNome,
    clienteEntregaVinculado,
    nomeUsuario,
    usuarioLogadoId,
    origem,
    removerPagamento,
    rotuloModeloNfe,
    setValorRecebido,
    totalPagamentos,
    totalPagamentosLancados,
    totalProdutos,
    trocoLancamento,
    valorAPagarLancamento,
    valorRecebido,
  } = useNovoPedidoFormContext()

  const divergenciaPagamentoAposEdicao = ajustandoPagamentoAposEdicaoItens
    ? divergenciaPagamentoVsTotalPedido(totalProdutos, totalPagamentosLancados)
    : null
  const direcaoPagamentoAposEdicao = ajustandoPagamentoAposEdicaoItens
    ? classificarDivergenciaPagamentoVsTotal(totalProdutos, totalPagamentosLancados)
    : null

  return (
    <>            {/* STEP 4: Detalhes da Venda (visualização ou após criar pedido) */}
            {currentStep === 4 && !isLoadingVenda && (
              <div className="min-w-0 space-y-4 py-2">
                {abaDetalhesPedido === 'notaFiscal' && podeExibirAbaNotaFiscal ? (
                  <PedidoDetalhesNotaFiscal
                    role="tabpanel"
                    aria-labelledby="tab-detalhes-nota-fiscal"
                    documentoFiscalId={resumoFiscal?.documentoFiscalId}
                    statusFiscal={resumoFiscal?.status ?? statusFiscalUnificado}
                  >
                    <div className="flex flex-col gap-3 rounded-lg border-2 border-primary/20 bg-gray-50/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <h3 className="text-lg font-semibold text-primary">
                        Resumo da Nota Fiscal modelo: {rotuloModeloNfe(resumoFiscal?.modelo)}
                      </h3>
                      {resumoFiscal?.documentoFiscalId &&
                        statusFiscalEhEmitida(resumoFiscal.status, statusFiscalUnificado) && (
                          <Button
                            type="button"
                            variant="outlined"
                            className="shrink-0 !border-primary !text-primary hover:!bg-primary/5"
                            onClick={() => {
                              void abrirDocumentoFiscalPdf(
                                resumoFiscal.documentoFiscalId!,
                                tipoDocFiscalFromModelo(resumoFiscal.modelo)
                              )
                            }}
                          >
                            Ver{' '}
                            {tipoDocFiscalFromModelo(resumoFiscal.modelo) === 'NFE'
                              ? 'NFe'
                              : 'NFCe'}
                          </Button>
                        )}
                    </div>

                    {!resumoFiscal ? (
                      <div className="rounded-lg border border-dashed border-amber-300/80 bg-amber-50/90 px-6 py-10 text-center">
                        <p className="text-sm leading-relaxed text-amber-950/90">
                          Nenhum resumo fiscal disponível para esta venda. Isso pode ocorrer se
                          ainda não houver nota emitida ou se o backend não retornou o objeto{' '}
                          <span className="font-semibold">resumoFiscal</span>.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
                        <div className="divide-y divide-gray-100">
                          {(
                            [
                              {
                                label: 'Status',
                                value: resumoFiscal.status ?? '—',
                              },
                              {
                                label: 'Retorno SEFAZ',
                                value: resumoFiscal.retornoSefaz ?? '—',
                                multiline: true,
                              },
                              {
                                label: 'Código retorno',
                                value: resumoFiscal.codigoRetorno ?? '—',
                              },
                              {
                                label: 'Número ' + rotuloModeloNfe(resumoFiscal.modelo ?? null),
                                value:
                                  resumoFiscal.numero != null ? String(resumoFiscal.numero) : '—',
                              },
                              {
                                label: 'Série',
                                value: resumoFiscal.serie ?? '—',
                              },
                              {
                                label: 'Data de emissão',
                                value: formatarDataHoraResumoFiscal(resumoFiscal.dataEmissao),
                              },
                              {
                                label: 'Modelo',
                                value: rotuloModeloNfe(resumoFiscal.modelo ?? null),
                              },
                              {
                                label: 'Chave fiscal',
                                value: resumoFiscal.chaveFiscal ?? '—',
                                monospace: true,
                              },
                              {
                                label: 'Data de criação',
                                value: formatarDataHoraResumoFiscal(resumoFiscal.dataCriacao),
                              },
                              {
                                label: 'Última modificação',
                                value: formatarDataHoraResumoFiscal(
                                  resumoFiscal.dataUltimaModificacao
                                ),
                              },
                            ] as const
                          ).map((row, idx) => (
                            <div
                              key={row.label}
                              className={`flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4 ${
                                idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/80'
                              }`}
                            >
                              <span className="shrink-0 text-xs font-semibold text-gray-600 sm:text-sm">
                                {row.label}
                              </span>
                              <span
                                className={`break-words text-right text-sm text-gray-900 sm:max-w-[min(100%,28rem)] sm:text-left ${
                                  'monospace' in row && row.monospace ? 'text-sm' : ''
                                } ${
                                  'multiline' in row && row.multiline ? 'whitespace-pre-wrap' : ''
                                }`}
                              >
                                {row.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </PedidoDetalhesNotaFiscal>
                ) : (
                  <>
                    {abaDetalhesPedido === 'dadosEntrega' && (
                      <PedidoDetalhesEntrega
                        role="tabpanel"
                        aria-labelledby="tab-detalhes-dados-entrega"
                      />
                    )}

                    {abaDetalhesPedido === 'infoPedido' &&
                      (usarVisaoUnicaDelivery ? (
                        <PedidoDetalhesVisaoUnica />
                      ) : (
                        <PedidoDetalhesResumoBalcao />
                      ))}

                    {abaDetalhesPedido === 'listaProdutos' && <PedidoDetalhesProdutosLista />}

                    {/* Total do Pedido */}
                    {abaDetalhesPedido === 'listaProdutos' && (
                      <div className="space-y-2">
                        {taxaEntregaTemValor(detalhesEntregaPedido?.taxaEntrega) && (
                          <div className="flex items-center justify-end gap-2 text-sm">
                            <span className="font-semibold text-gray-700">Taxa de entrega:</span>
                            <span className="font-semibold text-primary">
                              +{' '}
                              {transformarParaReal(
                                Number(detalhesEntregaPedido?.taxaEntrega?.valor)
                              )}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-end gap-2">
                          <span className="text-sm font-semibold text-gray-700">
                            Total do Pedido:
                          </span>
                          <span className="text-lg font-semibold text-primary">
                            {transformarParaReal(totalProdutos)}
                          </span>
                        </div>
                      </div>
                    )}

                    {abaDetalhesPedido === 'listaProdutos' && resumoFinanceiroDetalhes && (
                      <div className="rounded-lg border bg-white px-3 py-3 sm:px-4">
                        <h3 className="mb-2 text-base font-semibold sm:text-lg">Resumo Financeiro</h3>
                        <div className="space-y-1.5 text-sm">
                          <div className="flex items-start justify-between gap-3">
                            <span className="min-w-0 text-gray-700">A - Total de itens lançados (+)</span>
                            <span className="shrink-0 font-semibold tabular-nums text-gray-900">
                              {formatarNumeroComMilhar(resumoFinanceiroDetalhes.totalItensLancados)}
                            </span>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <span className="min-w-0 text-gray-700">B - Taxas de entrega (+)</span>
                            <span className="shrink-0 font-semibold tabular-nums text-gray-900">
                              {formatarNumeroComMilhar(
                                resumoFinanceiroDetalhes.totalTaxasEntrega
                              )}
                            </span>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <span className="min-w-0 text-gray-700">C - Total de itens cancelados (-)</span>
                            <span className="shrink-0 font-semibold tabular-nums text-gray-900 line-through">
                              {formatarNumeroComMilhar(
                                resumoFinanceiroDetalhes.totalItensCancelados
                              )}
                            </span>
                          </div>
                          <div className="mt-1 flex items-start justify-between gap-3 border-t pt-1.5">
                            <span className="min-w-0 text-gray-700">
                              D - Total de itens (A + B - C)
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums text-gray-900">
                              {formatarNumeroComMilhar(resumoFinanceiroDetalhes.totalDosItens)}
                            </span>
                          </div>
                          <div className="mt-3 flex items-start justify-between gap-3">
                            <span className="min-w-0 text-gray-700">Total de descontos na conta</span>
                            <span className="shrink-0 font-semibold tabular-nums text-gray-900">
                              {formatarNumeroComMilhar(
                                resumoFinanceiroDetalhes.totalDescontosConta
                              )}
                            </span>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <span className="min-w-0 text-gray-700">Total de acréscimos na conta</span>
                            <span className="shrink-0 font-semibold tabular-nums text-gray-900">
                              {formatarNumeroComMilhar(
                                resumoFinanceiroDetalhes.totalAcrescimosConta
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Pagamentos (se status finalizada ou pendente emissão) */}
                    {abaDetalhesPedido === 'pagamentos' && (
                      <PedidoDetalhesPagamentos
                        role="tabpanel"
                        aria-labelledby="tab-detalhes-pagamentos"
                      >
                        <h3 className="mb-2 text-lg font-semibold">Pagamentos</h3>

                        {ajustandoPagamentoAposEdicaoItens &&
                        divergenciaPagamentoAposEdicao &&
                        direcaoPagamentoAposEdicao ? (
                          <BannerAjustePagamentoAposEdicao
                            direcao={direcaoPagamentoAposEdicao}
                            diferenca={divergenciaPagamentoAposEdicao.diferenca}
                          />
                        ) : null}

                        {/* Total Pago e Troco */}
                        <div className="mb-2 border-t pt-2 text-sm">
                          {taxaEntregaTemValor(detalhesEntregaPedido?.taxaEntrega) && (
                            <div className="mb-1 flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold text-gray-700">
                                Taxa de entrega:
                              </span>
                              <span className="text-sm font-semibold text-primary">
                                +{' '}
                                {transformarParaReal(
                                  Number(detalhesEntregaPedido?.taxaEntrega?.valor)
                                )}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-gray-700">
                              Total do Pedido:
                            </span>
                            <span className="text-lg font-semibold text-primary">
                              {transformarParaReal(totalProdutos)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between rounded-lg bg-gray-100 p-1">
                            <span className="font-semibold text-gray-700">
                              Total Recebido (Efetivo):
                            </span>
                            <span className="text-base font-semibold text-green-700">
                              {transformarParaReal(totalPagamentos)}
                            </span>
                          </div>
                          {(totalPagamentosLancados - totalPagamentos) > 0 && (
                            <div className="mt-1 flex items-center justify-between rounded-lg bg-amber-50 p-1">
                              <span className="font-semibold text-gray-700">
                                A receber na entrega:
                              </span>
                              <span className="text-base font-semibold text-amber-700">
                                {transformarParaReal(totalPagamentosLancados - totalPagamentos)}
                              </span>
                            </div>
                          )}
                          {trocoLancamento > 0 && (
                            <div className="mt-2 flex items-center justify-between">
                              <span className="font-semibold text-gray-700">Troco:</span>
                              <span className="text-base font-semibold text-green-600">
                                {transformarParaReal(trocoLancamento)}
                              </span>
                            </div>
                          )}
                        </div>

                        {podeAjustarPagamentoEntregaEmAberto && (
                          <div className="mb-3 rounded-lg border border-primary/20 bg-primary/5 p-3">
                            <div className="mb-2">
                              <div>
                                <p className="text-sm font-semibold text-primary-text">
                                  Ajustar cobrança do entregador
                                </p>
                                <p className="text-xs text-secondary-text">
                                  Altere a forma, o valor a receber ou o troco antes de finalizar o pedido.
                                </p>
                              </div>
                            </div>

                            <div className="mb-2 grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  showToast.warning(
                                    'Tipo de cobrança bloqueado em venda já criada. Edite apenas forma, valor ou troco.'
                                  )
                                }}
                                aria-disabled="true"
                                className={`cursor-not-allowed rounded-lg border px-3 py-2 text-sm font-semibold opacity-80 ${
                                  fluxoPagamentoEntrega === 'cobrar_entregador'
                                    ? 'border-primary bg-primary text-white'
                                    : 'border-gray-200 bg-white text-primary-text'
                                }`}
                              >
                                Cobrar na entrega
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  showToast.warning(
                                    'Tipo de cobrança bloqueado em venda já criada. Edite apenas forma, valor ou troco.'
                                  )
                                }}
                                aria-disabled="true"
                                className={`cursor-not-allowed rounded-lg border px-3 py-2 text-sm font-semibold opacity-80 ${
                                  fluxoPagamentoEntrega === 'ja_pago'
                                    ? 'border-primary bg-primary text-white'
                                    : 'border-gray-200 bg-white text-primary-text'
                                }`}
                              >
                                Recebido pelo entregador
                              </button>
                            </div>

                            <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                              <span className="font-medium text-primary-text">Valor a receber:</span>
                              <input
                                type="text"
                                value={valorRecebido}
                                onChange={e => {
                                  const valorFormatado = formatarValorRecebido(e.target.value)
                                  setValorRecebido(valorFormatado)
                                }}
                                placeholder="0,00"
                                className="w-full min-w-0 rounded-lg border-2 bg-white p-1 text-right font-semibold transition-colors hover:border-primary-text sm:w-auto"
                              />
                            </div>

                            <div className="scrollbar-thin flex gap-3 overflow-x-auto pb-2">
                              {meiosPagamento.map((meio: any) => {
                                const Icone = obterIconeMeioPagamento(meio.getNome())
                                const semSaldoParaAdicionar =
                                  valorAPagarLancamento <= 0 && !valorRecebido.trim()
                                const estilo = estiloCardMeioPagamento(meio.getFormaPagamentoFiscal())
                                const { labelColor, labelFontWeight, ...estiloCard } = estilo
                                return (
                                  <button
                                    key={meio.getId()}
                                    type="button"
                                    onClick={() => adicionarPagamentoPorCard(meio.getId())}
                                    disabled={semSaldoParaAdicionar}
                                    style={estiloCard}
                                    className={`flex w-[150px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 transition-all hover:brightness-110 ${
                                      semSaldoParaAdicionar ? 'cursor-not-allowed opacity-50' : ''
                                    }`}
                                  >
                                    <Icone className="h-8 w-8 shrink-0" />
                                    <span
                                      className="line-clamp-2 w-full text-center text-xs leading-tight"
                                      style={{
                                        color: labelColor,
                                        fontWeight: labelFontWeight ?? 500,
                                      }}
                                    >
                                      {meio.getNome()}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}

                        {/* Cards das Formas de Pagamento */}
                        <div className="mb-2">
                          <Label className="mb-2 block text-base font-semibold">
                            {pagamentoModoCobranca
                              ? 'Formas previstas para cobrança'
                              : 'Formas de Pagamento Utilizadas'}
                          </Label>
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
                            {pagamentosVisiveisNaAbaDetalhes.map((pagamento: any, index: number) => {
                              const meio = meiosPagamento.find(
                                (m: any) => m.getId() === pagamento.meioPagamentoId
                              )
                              const nomeMeio =
                                meio?.getNome() ||
                                nomesMeiosPagamentoPedido[pagamento.meioPagamentoId] ||
                                'Meio de pagamento'
                              const Icone = meio
                                ? obterIconeMeioPagamento(meio.getNome())
                                : MdCreditCard
                              // Pagamentos cancelados são ocultados nesta aba
                              // (ver pagamentoDeveAparecerNosDetalhesPedido). A formatação de
                              // cancelado abaixo está comentada e preservada para uso futuro:
                              // quando houver pagamento efetivado e depois cancelado.
                              // const emCancelado = pagamentoComDestaqueCanceladoDetalhes(pagamento)
                              const rotuloPor = rotuloUsuarioPagamentoPedido({
                                realizadoPorId: pagamento.realizadoPorId,
                                realizadoPorNome: pagamento.realizadoPorNome,
                                pagamentoId: pagamento.id,
                                abertoPorId: detalhesPedidoMeta?.abertoPorId,
                                clienteId: clienteEntregaVinculado?.id,
                                nomesUsuariosPedido: pagamento.realizadoPorId
                                  ? {
                                      [pagamento.realizadoPorId]: formatarUsuarioPorId(
                                        pagamento.realizadoPorId
                                      ),
                                    }
                                  : {},
                                clienteNome,
                                nomeUsuarioGestor: nomeUsuario,
                                usuarioGestorId: usuarioLogadoId,
                                origem,
                              })
                              const dataPagamento = pagamento.dataCriacao

                              return (
                                <div
                                  key={index}
                                  className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg border-2 border-primary bg-white p-3 sm:min-w-[120px]"
                                  // className={`flex min-w-[120px] flex-col items-center justify-center gap-1 rounded-lg border-2 p-3 ${
                                  //   emCancelado
                                  //     ? 'border-red-400 bg-red-50'
                                  //     : 'border-primary bg-white'
                                  // }`}
                                >
                                  <Icone className="h-8 w-8 text-primary" />
                                  {/* <Icone className={`h-8 w-8 ${emCancelado ? 'text-red-600' : 'text-primary'}`} /> */}
                                  <span className="text-center text-xs font-medium">
                                    {/* className={`text-center text-xs font-medium ${emCancelado ? 'text-red-900' : ''}`} */}
                                    {nomeMeio}
                                  </span>
                                  <span className="text-sm font-semibold text-primary">
                                    {/* className={`text-sm font-semibold ${emCancelado ? 'text-red-700' : 'text-primary'}`} */}
                                    {transformarParaReal(pagamento.valor)}
                                  </span>
                                  {podeAjustarPagamentoEntregaEmAberto && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const idxCompleto = pagamentos.indexOf(pagamento)
                                        removerPagamento(
                                          idxCompleto >= 0 ? idxCompleto : index,
                                          pagamento.id
                                        )
                                      }}
                                      className="mt-1 inline-flex items-center gap-1 rounded border border-red-200 px-2 py-0.5 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                                    >
                                      <MdDelete className="h-3.5 w-3.5" />
                                      Remover
                                    </button>
                                  )}
                                  {/* Futuro: pagamento efetivado e depois cancelado
                                  {emCancelado && (
                                    <span className="text-center text-[11px] font-semibold text-red-600">
                                      Pagamento Cancelado
                                    </span>
                                  )} */}
                                  {(pagamento.cobrarNaEntrega || pagamento.naoEfetivo) && (
                                    <span className="text-center text-[11px] font-semibold text-amber-600">
                                      A cobrar na entrega
                                    </span>
                                  )}
                                  {!pagamento.cobrarNaEntrega && !pagamento.naoEfetivo && (
                                    <span className="text-center text-[11px] font-semibold text-green-600">
                                      Efetivo / Pago
                                    </span>
                                  )}
                                  <span className="text-center text-[11px] text-gray-500">
                                    {/* className={`text-center text-[11px] ${emCancelado ? 'text-red-800/80' : 'text-gray-500'}`} */}
                                    {/* {emCancelado ? 'Cancelado por' : 'Por'}:{' '} */}
                                    Por: {rotuloPor}
                                  </span>
                                  {dataPagamento && (
                                    <span className="text-center text-[11px] text-gray-500">
                                      {/* className={`text-center text-[11px] ${emCancelado ? 'text-red-800/80' : 'text-gray-500'}`} */}
                                      {formatarDataDetalhePedido(dataPagamento)}
                                    </span>
                                  )}
                                  {pagamento.isTefUsed && (
                                    <span className="text-center text-[11px] text-gray-500">
                                      {/* className={`text-center text-[11px] ${emCancelado ? 'text-red-700' : 'text-gray-500'}`} */}
                                      TEF:{' '}
                                      {pagamento.isTefConfirmed === true
                                        ? 'Confirmado'
                                        : pagamento.isTefConfirmed === false
                                          ? 'Não confirmado'
                                          : '—'}
                                    </span>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                          {pagamentos.length === 0 && (
                            <p className="py-4 text-sm text-gray-500">
                              Nenhum pagamento registrado.
                            </p>
                          )}
                          {pagamentos.length > 0 && pagamentosVisiveisNaAbaDetalhes.length === 0 && (
                            <p className="py-4 text-sm text-gray-500">
                              Nenhum pagamento efetivo para exibir (ex.: tentativas TEF pendentes de
                              confirmação).
                            </p>
                          )}
                        </div>
                      </PedidoDetalhesPagamentos>
                    )}
                  </>
                )}
              </div>
            )}
    </>
  )
}