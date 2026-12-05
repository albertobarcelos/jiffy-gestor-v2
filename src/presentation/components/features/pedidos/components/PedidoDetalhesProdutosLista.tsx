'use client'

import { useMemo } from 'react'
import { Button } from '@/src/presentation/components/ui/button'
import { obterUnidadeMedidaProdutoLinha } from '@/src/domain/policies/pedido/CarrinhoCatalogoPolicy'
import { formatarQuantidadeProdutoExibicao } from '@/src/shared/utils/quantidadeProdutoInput'
import { formatarUnidadeMedidaProdutoExibicao } from '@/src/shared/types/unidadeMedidaProduto'
import {
  ncmCestFiscalDoMapa,
  useNcmCestFiscalPorProdutoIds,
} from '@/src/presentation/hooks/pedidos/useNcmCestFiscalPorProdutoIds'
import { useNovoPedidoDetalheContext } from '../context/NovoPedidoDetalheContext'
import { useNovoPedidoFormContext } from '../context/NovoPedidoFormContext'
import { PedidoDetalhesObservacoesSection } from './PedidoDetalhesObservacoesSection'
import { PedidoDetalhesProdutos } from './PedidoDetalhesProdutos'
import {
  COLUNA_CEST_DETALHE_CLASS,
  COLUNA_NCM_DETALHE_CLASS,
  PedidoDetalheColunaFiscal,
  rotulosNcmCestFiscal,
} from './PedidoNcmCestFiscalTexto'

export function PedidoDetalhesProdutosLista() {
  const {
    handleAbrirEdicaoProdutoDetalhes,
    podeEditarItensPedidoDetalhe,
    handleEditarPedidoNoDetalhe,
    detalhesEntregaPedido,
  } = useNovoPedidoDetalheContext()
  const {
    calcularTotalProduto,
    formatarDataDetalhePedido,
    formatarDescontoAcrescimo,
    formatarNumeroComMilhar,
    formatarUsuarioPorId,
    formatarValorComplemento,
    produtos,
    produtosList,
    catalogoProdutosPorId,
    observacaoPedido,
  } = useNovoPedidoFormContext()

  const produtoIdsDetalhe = useMemo(
    () => produtos.map(produto => String(produto.produtoId ?? '')),
    [produtos]
  )
  const { data: ncmCestFiscalPorProdutoId, isPending: ncmCestFiscalCarregando } =
    useNcmCestFiscalPorProdutoIds(produtoIdsDetalhe)

  return (
    <PedidoDetalhesProdutos role="tabpanel" aria-labelledby="tab-detalhes-lista-produtos">
      <div className="@container p-2 sm:p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold sm:text-lg">Produtos do Pedido</h3>
          {podeEditarItensPedidoDetalhe ? (
            <Button
              type="button"
              variant="outlined"
              className="shrink-0 !border-primary !text-primary hover:!bg-primary/5"
              onClick={handleEditarPedidoNoDetalhe}
            >
              Editar Pedido
            </Button>
          ) : null}
        </div>
        {produtos.length === 0 ? (
          <div className="flex items-center justify-center py-4">
            <p className="text-sm text-gray-500">Nenhum produto selecionado</p>
          </div>
        ) : (
          <>
            <ul className="space-y-2 @xl:hidden">
              {produtos.map((produto, index) => {
                const unidadeMedida = obterUnidadeMedidaProdutoLinha(
                  produto,
                  catalogoProdutosPorId,
                  produtosList
                )
                const totalProdutoComComplementos =
                  produto.valorFinal !== null && produto.valorFinal !== undefined
                    ? produto.valorFinal
                    : calcularTotalProduto(produto)
                const fiscal = rotulosNcmCestFiscal(
                  ncmCestFiscalDoMapa(
                    ncmCestFiscalPorProdutoId,
                    String(produto.produtoId ?? '')
                  ),
                  ncmCestFiscalCarregando
                )
                const qtd = formatarQuantidadeProdutoExibicao(
                  produto.quantidade,
                  unidadeMedida
                )
                const unid = formatarUnidadeMedidaProdutoExibicao(unidadeMedida)
                const descAcres = formatarDescontoAcrescimo(produto)

                return (
                  <li key={`card-${index}`}>
                    <div
                      className="cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2.5"
                      onDoubleClick={() => handleAbrirEdicaoProdutoDetalhes(produto.produtoId)}
                      title="Duplo clique para editar este produto"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm leading-snug text-gray-900">
                            <span className="font-bold tabular-nums">{qtd}×</span>{' '}
                            <span className="break-words">{produto.nome}</span>
                            {unid ? (
                              <span className="ml-1 text-xs font-medium text-gray-500">
                                {unid}
                              </span>
                            ) : null}
                          </p>
                          {produto.observacao?.trim() ? (
                            <p className="mt-0.5 break-words text-[11px] text-gray-500">
                              Obs: {produto.observacao.trim()}
                            </p>
                          ) : null}
                          <p className="mt-1 text-[11px] text-gray-500">
                            NCM {fiscal.ncm} · CEST {fiscal.cest}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold tabular-nums text-gray-900">
                            R$ {formatarNumeroComMilhar(totalProdutoComComplementos)}
                          </p>
                          <p className="text-[11px] tabular-nums text-gray-500">
                            un. {formatarNumeroComMilhar(produto.valorUnitario)}
                          </p>
                          {descAcres && descAcres !== '—' && descAcres !== '0,00' ? (
                            <p className="text-[11px] tabular-nums text-gray-500">
                              {descAcres}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      {produto.complementos.map((complemento, compIndex) => (
                        <p
                          key={`comp-${index}-${compIndex}-${complemento.grupoId}-${complemento.id}`}
                          className="mt-1 flex justify-between gap-3 pl-3 text-xs text-gray-600"
                        >
                          <span className="min-w-0 break-words">
                            {complemento.quantidade}× {complemento.nome}
                          </span>
                          <span className="shrink-0 tabular-nums">
                            {formatarValorComplemento(
                              complemento.valor,
                              complemento.tipoImpactoPreco
                            )}
                          </span>
                        </p>
                      ))}
                      <p className="mt-1.5 break-words text-[11px] text-gray-500">
                        Por: {formatarUsuarioPorId(produto.lancadoPorId)} —{' '}
                        {formatarDataDetalhePedido(produto.dataLancamento || null)}
                      </p>
                      {produto.removido ? (
                        <p className="mt-0.5 text-[11px] text-red-600">
                          Removido por: {formatarUsuarioPorId(produto.removidoPorId)}{' '}
                          {formatarDataDetalhePedido(produto.dataRemocao || null)}
                        </p>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>

            <div className="hidden @xl:block">
              <div className="mb-2 flex gap-2 border-b border-gray-300 pb-2">
                <div className="flex w-[60px] flex-shrink-0 items-center justify-center">
                  <span className="text-center text-xs font-semibold text-gray-700">Qtd</span>
                </div>
                <div className="min-w-0 flex-[3]">
                  <span className="text-xs font-semibold text-gray-700">Produto</span>
                </div>
                <div className={COLUNA_NCM_DETALHE_CLASS}>
                  <span className="block text-center text-xs font-semibold text-gray-700">
                    NCM
                  </span>
                </div>
                <div className={COLUNA_CEST_DETALHE_CLASS}>
                  <span className="block text-center text-xs font-semibold text-gray-700">
                    CEST
                  </span>
                </div>
                <div className="w-11 shrink-0">
                  <span className="block text-center text-xs font-semibold text-gray-700">
                    Unid.
                  </span>
                </div>
                <div className="flex flex-1 justify-end">
                  <span className="text-right text-xs font-semibold text-gray-700">
                    Desc./Acres.
                  </span>
                </div>
                <div className="flex flex-1 justify-end">
                  <span className="text-right text-xs font-semibold text-gray-700">
                    Val Unit.
                  </span>
                </div>
                <div className="flex flex-1 justify-end">
                  <span className="text-right text-xs font-semibold text-gray-700">Total</span>
                </div>
              </div>
              <div className="space-y-1">
                {produtos.map((produto, index) => {
                  const unidadeMedida = obterUnidadeMedidaProdutoLinha(
                    produto,
                    catalogoProdutosPorId,
                    produtosList
                  )
                  const totalProdutoComComplementos =
                    produto.valorFinal !== null && produto.valorFinal !== undefined
                      ? produto.valorFinal
                      : calcularTotalProduto(produto)
                  const fiscal = rotulosNcmCestFiscal(
                    ncmCestFiscalDoMapa(
                      ncmCestFiscalPorProdutoId,
                      String(produto.produtoId ?? '')
                    ),
                    ncmCestFiscalCarregando
                  )

                  return (
                    <div key={`row-${index}`} className="space-y-0">
                      <div
                        className={`flex cursor-pointer items-start gap-1 rounded ${
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}
                        onDoubleClick={() =>
                          handleAbrirEdicaoProdutoDetalhes(produto.produtoId)
                        }
                        title="Duplo clique para editar este produto"
                      >
                        <div className="w-[60px] flex-shrink-0">
                          <span className="block text-center text-xs text-gray-900">
                            {formatarQuantidadeProdutoExibicao(
                              produto.quantidade,
                              unidadeMedida
                            )}
                          </span>
                        </div>
                        <div className="min-w-0 flex-[3]">
                          <span className="block truncate text-xs text-gray-900">
                            {produto.nome}
                          </span>
                          {produto.observacao?.trim() ? (
                            <span className="block truncate text-[11px] leading-tight text-gray-500">
                              Obs: {produto.observacao.trim()}
                            </span>
                          ) : null}
                        </div>
                        <div className={COLUNA_NCM_DETALHE_CLASS}>
                          <PedidoDetalheColunaFiscal
                            texto={fiscal.ncm}
                            vazio={fiscal.ncmVazio}
                            indisponivel={fiscal.indisponivel}
                          />
                        </div>
                        <div className={COLUNA_CEST_DETALHE_CLASS}>
                          <PedidoDetalheColunaFiscal
                            texto={fiscal.cest}
                            vazio={fiscal.cestVazio}
                            indisponivel={fiscal.indisponivel}
                          />
                        </div>
                        <div className="w-11 shrink-0">
                          <span className="block text-center text-xs text-gray-600">
                            {formatarUnidadeMedidaProdutoExibicao(unidadeMedida)}
                          </span>
                        </div>
                        <div className="flex-1">
                          <span className="block text-right text-xs text-gray-600">
                            {formatarDescontoAcrescimo(produto)}
                          </span>
                        </div>
                        <div className="flex-1">
                          <span className="block text-right text-xs text-gray-900">
                            {formatarNumeroComMilhar(produto.valorUnitario)}
                          </span>
                        </div>
                        <div className="flex-1">
                          <span className="block text-right text-xs font-semibold text-gray-900">
                            R$ {formatarNumeroComMilhar(totalProdutoComComplementos)}
                          </span>
                        </div>
                      </div>
                      {produto.complementos.map((complemento, compIndex) => (
                        <div
                          key={`comp-${index}-${compIndex}-${complemento.grupoId}-${complemento.id}`}
                          className={`-mt-0.5 flex items-center gap-1 rounded ${
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                          }`}
                          style={{ minHeight: '24px' }}
                        >
                          <div className="w-[60px] flex-shrink-0 pl-4">
                            <span className="block text-right text-xs text-gray-600">
                              {complemento.quantidade}
                            </span>
                          </div>
                          <div className="min-w-0 flex-[3] pl-4">
                            <span className="block truncate text-xs leading-tight text-gray-600">
                              {complemento.nome}
                            </span>
                          </div>
                          <div className={COLUNA_NCM_DETALHE_CLASS} aria-hidden />
                          <div className={COLUNA_CEST_DETALHE_CLASS} aria-hidden />
                          <div className="w-11 shrink-0" aria-hidden />
                          <div className="flex-1" />
                          <div className="flex-1">
                            <span className="block text-right text-xs leading-tight text-gray-600">
                              {formatarValorComplemento(
                                complemento.valor,
                                complemento.tipoImpactoPreco
                              )}
                            </span>
                          </div>
                          <div className="flex-1" />
                        </div>
                      ))}
                      <div className="flex justify-start px-6 pb-1 text-[11px] text-gray-500">
                        <span>
                          Por: {formatarUsuarioPorId(produto.lancadoPorId)} -{' '}
                          {formatarDataDetalhePedido(produto.dataLancamento || null)}
                        </span>
                      </div>
                      {produto.removido ? (
                        <div className="flex justify-between px-1 pb-1 text-[11px] text-red-600">
                          <span>
                            Removido por: {formatarUsuarioPorId(produto.removidoPorId)}
                          </span>
                          <span>
                            {formatarDataDetalhePedido(produto.dataRemocao || null)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>

            <PedidoDetalhesObservacoesSection
              observacaoPedido={observacaoPedido}
              observacaoPedidoEntrega={detalhesEntregaPedido?.observacaoPedido}
              produtos={produtos}
              variant="compact"
              incluirObservacoesItens={false}
              className="mt-2 border-t border-gray-200 px-1 pt-2"
            />
          </>
        )}
      </div>
    </PedidoDetalhesProdutos>
  )
}
