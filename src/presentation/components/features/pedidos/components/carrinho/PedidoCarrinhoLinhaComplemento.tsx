'use client'

import type { ComplementoSelecionado, ProdutoSelecionado } from '@/src/domain/types/pedido'
import type { UnidadeMedidaProduto } from '@/src/shared/types/unidadeMedidaProduto'
import {
  ajustarQuantidadeComplementoLivre,
  controleQuantidadeComplementoNaLinha,
} from '@/src/domain/policies/pedido/ComplementoQuantidadeLinhaPolicy'
import {
  alteracaoComplementoRespeitaMinimoGrupo,
  podeIncrementarComplementoNoGrupo,
  quantidadeSelecionadaNoGrupoCarrinho,
} from '@/src/domain/policies/pedido/GrupoComplementoLimitesPolicy'
import { MdDeleteOutline } from 'react-icons/md'
import { useNovoPedidoFormContext } from '../../context/NovoPedidoFormContext'
import { useNovoPedidoUIContext } from '../../context/NovoPedidoUIContext'
import { criarHandlersLongPressLinha } from '../../utils/longPressLinhaPedido'
import { obterLimitesGrupoComplementoCarrinho } from '../../utils/obterLimitesGrupoComplementoCarrinho'
import { PedidoCarrinhoQtdStepper } from './PedidoCarrinhoQtdStepper'
import {
  ACAO_REMOVER_CLASS,
  CARRINHO_PRODUTOS_GRID_CLASS,
  COMPLEMENTO_CARRINHO_COMPACTO_DESNIVEL_CLASS,
  COMPLEMENTO_CARRINHO_NOME_DESLOCAMENTO_CLASS,
} from './pedidoCarrinhoLayout'

type PedidoCarrinhoLinhaComplementoProps = {
  produto: ProdutoSelecionado
  index: number
  complemento: ComplementoSelecionado
  compIndex: number
  unidadeMedida: UnidadeMedidaProduto
  compacto?: boolean
}

export function PedidoCarrinhoLinhaComplemento({
  produto,
  index,
  complemento,
  compIndex,
  unidadeMedida,
  compacto = false,
}: PedidoCarrinhoLinhaComplementoProps) {
  const {
    atualizarComplemento,
    catalogoProdutosPorId,
    formatarValorComplemento,
    abrirEdicaoComplementoNoPainel,
    abrirModalComplementosProdutoExistente,
    removerComplemento,
    setValoresEmEdicao,
    valoresEmEdicao,
  } = useNovoPedidoFormContext()
  const {
    longPressComplementoIndexRef,
    longPressComplementoTimeoutRef,
  } = useNovoPedidoUIContext()

  const compKey = `comp-${index}-${compIndex}-${complemento.grupoId}-${complemento.id}`
  const qtdCompKey = `qtd-${compKey}`
  const controle = controleQuantidadeComplementoNaLinha(
    produto.quantidade,
    complemento.quantidade,
    unidadeMedida
  )

  const grupo = obterLimitesGrupoComplementoCarrinho(
    catalogoProdutosPorId[produto.produtoId],
    complemento.grupoId
  )
  const quantidadeNoGrupo = quantidadeSelecionadaNoGrupoCarrinho(
    produto.complementos,
    complemento.grupoId
  )
  const remocaoBloqueadaPorMinimo = !alteracaoComplementoRespeitaMinimoGrupo(
    grupo,
    quantidadeNoGrupo - Math.max(0, Math.floor(complemento.quantidade))
  ).permitido
  const reducaoBloqueadaPorMinimo = !alteracaoComplementoRespeitaMinimoGrupo(
    grupo,
    quantidadeNoGrupo - 1
  ).permitido
  const incrementoBloqueadoPorMaximo =
    grupo != null && !podeIncrementarComplementoNoGrupo(grupo, quantidadeNoGrupo + 1)
  const menosDesabilitado = controle.menosDesabilitado || reducaoBloqueadaPorMinimo
  const maisDesabilitado = controle.maisDesabilitado || incrementoBloqueadoPorMaximo

  const longPress = criarHandlersLongPressLinha({
    index,
    indexRef: longPressComplementoIndexRef,
    timeoutRef: longPressComplementoTimeoutRef,
    onLongPress: () => {
      void abrirModalComplementosProdutoExistente(index)
    },
  })

  const qtdStepper = (
      <PedidoCarrinhoQtdStepper
        ariaLabelMenos="Diminuir quantidade do complemento"
        ariaLabelMais="Aumentar quantidade do complemento"
        ariaLabelQuantidade="Quantidade do complemento"
        inputMode="numeric"
        readOnly={controle.travada}
        value={
          valoresEmEdicao[qtdCompKey] !== undefined
            ? valoresEmEdicao[qtdCompKey]
            : String(controle.quantidadeExibida)
        }
        menosDisabled={menosDesabilitado}
        maisDisabled={maisDesabilitado}
        inputClassName="h-6 w-7 min-w-0 border-0 bg-transparent p-0 text-center text-xs font-medium tabular-nums text-gray-600 focus:outline-none"
        onMenos={e => {
          e.stopPropagation()
          if (menosDesabilitado) return
          atualizarComplemento(
            index,
            compIndex,
            'quantidade',
            ajustarQuantidadeComplementoLivre(complemento.quantidade, -1)
          )
          setValoresEmEdicao((prev: Record<string | number, string>) => {
            const next = { ...prev }
            delete next[qtdCompKey]
            return next
          })
        }}
        onMais={e => {
          e.stopPropagation()
          if (maisDesabilitado) return
          atualizarComplemento(
            index,
            compIndex,
            'quantidade',
            ajustarQuantidadeComplementoLivre(complemento.quantidade, 1)
          )
          setValoresEmEdicao((prev: Record<string | number, string>) => {
            const next = { ...prev }
            delete next[qtdCompKey]
            return next
          })
        }}
        onChange={e => {
          if (controle.travada) return
          e.stopPropagation()
          const digits = e.target.value.replace(/\D/g, '')
          setValoresEmEdicao((prev: Record<string | number, string>) => ({
            ...prev,
            [qtdCompKey]: digits,
          }))
          if (digits !== '') {
            const valor = parseInt(digits, 10)
            if (Number.isFinite(valor) && valor >= 1) {
              atualizarComplemento(index, compIndex, 'quantidade', valor)
            }
          }
        }}
        onFocus={e => {
          if (controle.travada) return
          e.stopPropagation()
          setValoresEmEdicao((prev: Record<string | number, string>) => ({
            ...prev,
            [qtdCompKey]: String(Math.floor(complemento.quantidade)),
          }))
          setTimeout(() => e.target.select(), 0)
        }}
        onBlur={e => {
          if (controle.travada) return
          e.stopPropagation()
          const digits = e.target.value.replace(/\D/g, '')
          const valor = parseInt(digits, 10)
          const qtdFinal = Number.isFinite(valor) && valor >= 1 ? valor : 1
          atualizarComplemento(index, compIndex, 'quantidade', qtdFinal)
          setValoresEmEdicao((prev: Record<string | number, string>) => {
            const next = { ...prev }
            delete next[qtdCompKey]
            return next
          })
        }}
        onKeyDown={e => {
          e.stopPropagation()
            if (e.key === 'Enter') {
              e.currentTarget.blur()
            }
          }}
        />
  )

  const fundoLinha = index % 2 === 0 ? 'bg-white' : 'bg-gray-50'

  const botaoRemover = (
      <div
        className="flex items-center justify-end gap-0.5"
        onClick={e => e.stopPropagation()}
        onMouseDown={e => e.stopPropagation()}
      >
        {compacto ? null : <span className="block h-7 w-7 shrink-0" aria-hidden />}
        <button
          onClick={() => {
            if (remocaoBloqueadaPorMinimo) return
            removerComplemento(index, compIndex)
          }}
          type="button"
          disabled={remocaoBloqueadaPorMinimo}
          title={
            remocaoBloqueadaPorMinimo
              ? `Mínimo de ${grupo?.qtdMinima ?? 0} em "${grupo?.nome ?? 'grupo'}"`
              : 'Remover complemento'
          }
          aria-label={
            remocaoBloqueadaPorMinimo
              ? 'Remoção bloqueada pelo mínimo do grupo'
              : 'Remover complemento'
          }
          className={`${ACAO_REMOVER_CLASS} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <MdDeleteOutline className="h-4 w-4" />
        </button>
      </div>
  )

  if (compacto) {
    return (
      <div
        className={`flex items-center gap-2 ${COMPLEMENTO_CARRINHO_COMPACTO_DESNIVEL_CLASS} ${fundoLinha} cursor-pointer`}
        {...longPress}
      >
        <div className="shrink-0">{qtdStepper}</div>
        <span
          className="min-w-0 flex-1 truncate text-xs leading-tight text-gray-600"
          title="Duplo clique para editar o complemento"
          onDoubleClick={e => {
            e.stopPropagation()
            abrirEdicaoComplementoNoPainel(complemento.id, {
              produtoIdCarrinho: produto.produtoId,
            })
          }}
        >
          {complemento.nome}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-gray-600">
          {formatarValorComplemento(complemento.valor, complemento.tipoImpactoPreco)}
        </span>
        {botaoRemover}
      </div>
    )
  }

  return (
    <div
      className={`-mt-0.5 rounded ${fundoLinha} cursor-pointer hover:bg-gray-100 ${CARRINHO_PRODUTOS_GRID_CLASS}`}
      style={{ minHeight: '24px' }}
      {...longPress}
    >
      {qtdStepper}
      <div className={`min-w-0 ${COMPLEMENTO_CARRINHO_NOME_DESLOCAMENTO_CLASS}`}>
        <span
          className="block truncate text-xs leading-tight text-gray-600 cursor-pointer"
          title="Duplo clique para editar o complemento"
          onDoubleClick={e => {
            e.stopPropagation()
            abrirEdicaoComplementoNoPainel(complemento.id, {
              produtoIdCarrinho: produto.produtoId,
            })
          }}
        >
          {complemento.nome}
        </span>
      </div>
      <div aria-hidden />
      <div className="min-w-0">
        <span className="block truncate px-1 text-right text-xs leading-tight tabular-nums text-gray-600">
          {formatarValorComplemento(complemento.valor, complemento.tipoImpactoPreco)}
        </span>
      </div>
      <div aria-hidden />
      <div aria-hidden />
      {botaoRemover}
    </div>
  )
}
