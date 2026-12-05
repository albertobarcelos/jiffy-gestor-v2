'use client'

import { MdEdit, MdRemove } from 'react-icons/md'
import { Textarea } from '@/src/presentation/components/ui/textarea'
import {
  OBSERVACAO_PEDIDO_MAX_CHARS,
  observacaoTextoParcialInvalido,
} from '@/src/shared/helpers/observacaoPedido'
import { transformarParaReal } from '@/src/shared/utils/formatters'

type PedidoCarrinhoObservacaoTotalProps = {
  temProdutos: boolean
  observacaoPedido: string
  observacaoPedidoVisivel: boolean
  totalProdutos: number
  /** Subtotal só dos itens (sem taxa). Exibido quando há taxa de entrega. */
  subtotalProdutos?: number
  /** Taxa já embutida em `totalProdutos`. */
  valorTaxaEntrega?: number
  /** false na edição de pedido existente: observação geral não persiste no PATCH. */
  observacaoEditavel?: boolean
  compacto?: boolean
  onObservacaoChange: (valor: string) => void
  onToggleObservacao: () => void
}

export function PedidoCarrinhoObservacaoTotal({
  temProdutos,
  observacaoPedido,
  observacaoPedidoVisivel,
  totalProdutos,
  subtotalProdutos,
  valorTaxaEntrega = 0,
  observacaoEditavel = true,
  compacto = false,
  onObservacaoChange,
  onToggleObservacao,
}: PedidoCarrinhoObservacaoTotalProps) {
  const taxaEntrega = Number(valorTaxaEntrega)
  const mostrarTaxaEntrega = Number.isFinite(taxaEntrega) && taxaEntrega > 0
  const subtotal =
    subtotalProdutos != null && Number.isFinite(subtotalProdutos)
      ? subtotalProdutos
      : totalProdutos - (mostrarTaxaEntrega ? taxaEntrega : 0)
  const mostrarBotaoRecado =
    temProdutos && observacaoEditavel && (!observacaoPedidoVisivel || !observacaoPedido.trim())

  const linhaValor = (rotulo: string, valor: string, valorClassName: string) => (
    <div
      className={`flex min-w-0 items-baseline gap-2 text-sm ${
        compacto ? 'w-full justify-between' : ''
      }`}
    >
      <span className="shrink-0 font-semibold text-gray-700">{rotulo}</span>
      <span className={`whitespace-nowrap font-semibold tabular-nums ${valorClassName}`}>
        {valor}
      </span>
    </div>
  )

  return (
    <div
      className={
        compacto
          ? 'flex shrink-0 flex-col gap-2 border-t border-gray-200 bg-white px-3 py-2.5'
          : 'flex shrink-0 flex-col gap-2 border-t border-gray-200 bg-white'
      }
    >
      {temProdutos && observacaoEditavel && observacaoPedidoVisivel ? (
        <div className={compacto ? '' : 'px-2 pt-2'}>
          <Textarea
            label="Observação do pedido"
            placeholder="Instruções gerais para o pedido (opcional)"
            value={observacaoPedido}
            onChange={e => onObservacaoChange(e.target.value)}
            inputProps={{ maxLength: OBSERVACAO_PEDIDO_MAX_CHARS }}
            error={observacaoTextoParcialInvalido(observacaoPedido)}
            helperText={
              observacaoTextoParcialInvalido(observacaoPedido)
                ? 'Mínimo 3 caracteres (ou deixe vazio).'
                : `${observacaoPedido.length}/${OBSERVACAO_PEDIDO_MAX_CHARS} caracteres`
            }
            rows={2}
          />
        </div>
      ) : null}
      <div
        className={
          compacto
            ? 'flex min-w-0 flex-col gap-2'
            : 'flex items-center justify-between gap-2 px-2 py-2'
        }
      >
        {mostrarBotaoRecado ? (
          <button
            type="button"
            aria-label={
              observacaoPedidoVisivel
                ? 'Ocultar observação do pedido'
                : 'Adicionar observação ao pedido'
            }
            onClick={onToggleObservacao}
            className={
              compacto
                ? 'flex h-9 w-full min-w-0 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-gray-700 transition-colors hover:border-primary hover:text-primary'
                : 'flex h-7 max-w-full items-center gap-1.5 rounded border border-gray-300 bg-white px-2 text-gray-600 transition-colors hover:border-primary hover:text-primary'
            }
          >
            {observacaoPedidoVisivel ? (
              <MdRemove className="h-4 w-4 shrink-0" />
            ) : (
              <MdEdit className="h-4 w-4 shrink-0" />
            )}
            <span className={`font-medium ${compacto ? 'text-sm' : 'truncate text-xs'}`}>
              {observacaoPedidoVisivel ? 'Ocultar recado' : 'Deixar um recado no pedido'}
            </span>
          </button>
        ) : null}
        <div
          className={
            compacto
              ? 'flex w-full min-w-0 flex-col gap-0.5'
              : 'ml-auto flex flex-col items-end gap-0.5 px-2 py-2'
          }
        >
          {mostrarTaxaEntrega ? (
            <>
              {linhaValor('Produtos:', transformarParaReal(subtotal), 'text-gray-900')}
              {linhaValor(
                'Taxa de entrega:',
                `+ ${transformarParaReal(taxaEntrega)}`,
                'text-primary'
              )}
            </>
          ) : null}
          {linhaValor(
            compacto ? 'Total do Pedido' : 'Total do Pedido:',
            transformarParaReal(totalProdutos),
            compacto ? 'text-xl text-primary' : 'text-lg text-primary'
          )}
        </div>
      </div>
    </div>
  )
}
