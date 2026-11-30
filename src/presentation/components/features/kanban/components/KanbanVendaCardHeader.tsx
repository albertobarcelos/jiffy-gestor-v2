'use client'

import Tooltip from '@mui/material/Tooltip'
import { MdEdit } from 'react-icons/md'
import { TipoVendaIcon } from '@/src/presentation/components/features/vendas/TipoVendaIcon'
import { useEmpresaMe } from '@/src/presentation/hooks/useEmpresaMe'
import { StatusFiscalBadge } from '../../fiscal/StatusFiscalBadge'
import { fiscalKanbanPodeReemitirAposCooldown } from '../rules/vendasKanban.rules'
import {
  codigoVendaKanban,
  rotuloNumeroVendaKanban,
  type TipoVendaExibicaoCard,
} from '../utils/kanbanVendaCardViewModel'
import { resolverPrevisaoEntregaKanbanCardDisplay } from '../utils/kanbanDeliveryCardDisplay'
import type { Venda } from '../types'

export interface KanbanVendaCardHeaderProps {
  venda: Venda
  exibirMetaDeliveryKanban: boolean
  prefixoLinhaOrigemCard: string
  clienteNome: string
  valorFormatado: string
  podeEditarProdutosNaVenda: boolean
  onEditarProdutos?: (venda: Venda) => void
  formaCobrancaKanban: string | null
  formaPagamentoKanban: string | null
  observacaoPedidoTexto: string
  tipoVendaExibicao: TipoVendaExibicaoCard
  exibirColunaTipoVenda: boolean
  exibirAcaoAlterarTipoPedido: boolean
  onAbrirAlterarTipoPedido: () => void
  ocultarIconeTipoVenda?: boolean
}

function TipoVendaIconCard({
  venda,
  tipoVendaExibicao,
  exibirColunaTipoVenda,
  exibirAcaoAlterarTipoPedido,
  onAbrirAlterarTipoPedido,
}: Pick<
  KanbanVendaCardHeaderProps,
  | 'venda'
  | 'tipoVendaExibicao'
  | 'exibirColunaTipoVenda'
  | 'exibirAcaoAlterarTipoPedido'
  | 'onAbrirAlterarTipoPedido'
>) {
  if (!exibirColunaTipoVenda) return null

  const icon = (
    <TipoVendaIcon
      tipoVenda={
        tipoVendaExibicao as 'balcao' | 'mesa' | 'gestor' | 'entrega' | 'retirada' | 'delivery'
      }
      numeroMesa={tipoVendaExibicao === 'mesa' ? venda.numeroMesa : undefined}
      size={56}
      containerScale={0.9}
      corPrincipal="var(--color-primary)"
      corTexto="var(--color-info)"
      corBalcao="var(--color-primary)"
      corGestor="var(--color-primary)"
      corEntrega="var(--color-primary)"
      corBorda="var(--color-primary)"
    />
  )

  if (exibirAcaoAlterarTipoPedido) {
    return (
      <span
        role="button"
        tabIndex={0}
        title="Clique duas vezes para alterar o tipo do pedido (entrega/retirada)"
        aria-label="Alterar tipo do pedido (entrega ou retirada)"
        className="cursor-pointer select-none"
        onClick={e => e.stopPropagation()}
        onDoubleClick={e => {
          e.stopPropagation()
          onAbrirAlterarTipoPedido()
        }}
      >
        {icon}
      </span>
    )
  }

  return icon
}

function ClienteValorBlock({
  clienteNome,
  valorFormatado,
}: Pick<KanbanVendaCardHeaderProps, 'clienteNome' | 'valorFormatado'>) {
  return (
    <>
      <div className="flex min-w-0 items-center gap-1">
        <span className="min-w-0 truncate text-sm font-semibold uppercase text-primary-text">
          {clienteNome}
        </span>
      </div>
      <span className="text-sm font-semibold text-gray-900">{valorFormatado}</span>
    </>
  )
}

function BadgeAgendaKanban({ janela }: { janela: string }) {
  return (
    <p
      className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-sky-100 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-sky-950"
      title={`Pedido agendado: ${janela}`}
    >
      <span>Agenda</span>
      <span className="font-bold normal-case tracking-normal">{janela}</span>
    </p>
  )
}

function RotuloCobrancaKanban({ rotulo }: { rotulo: string }) {
  const jaPago = rotulo === 'Já foi pago'

  return (
    <p
      className={
        jaPago
          ? 'mt-0.5 inline-flex rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-950'
          : 'mt-0.5 inline-flex rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-950'
      }
    >
      {rotulo}
    </p>
  )
}

function BlocoStatusFiscal({ venda }: { venda: Venda }) {
  if (!venda.statusFiscal) return null

  return (
    <>
      <div className="mt-1 flex items-center">
        <StatusFiscalBadge
          status={
            fiscalKanbanPodeReemitirAposCooldown(venda) ? 'REJEITADA' : venda.statusFiscal
          }
          tone="neutral"
        />
      </div>
      {venda.numeroFiscal &&
        (venda.statusFiscal === 'EMITIDA' || venda.statusFiscal === 'INUTILIZADA') && (
          <div className="mt-0.5">
            <span className="text-xs font-semibold text-gray-900">
              {venda.tipoDocFiscal === 'NFCE' ? 'NFCe' : 'NFe'} Nº {venda.numeroFiscal}
              {venda.serieFiscal && ` / Série ${venda.serieFiscal}`}
            </span>
          </div>
        )}
    </>
  )
}

export function KanbanVendaCardHeader(props: KanbanVendaCardHeaderProps) {
  const {
    venda,
    exibirMetaDeliveryKanban,
    prefixoLinhaOrigemCard,
    clienteNome,
    valorFormatado,
    podeEditarProdutosNaVenda,
    onEditarProdutos,
    formaCobrancaKanban,
    formaPagamentoKanban,
    observacaoPedidoTexto,
    tipoVendaExibicao,
    exibirColunaTipoVenda,
    exibirAcaoAlterarTipoPedido,
    onAbrirAlterarTipoPedido,
    ocultarIconeTipoVenda = false,
  } = props

  const { timezoneAgregacao } = useEmpresaMe()
  const codigoVenda = codigoVendaKanban(venda)
  const linhaVenda = rotuloNumeroVendaKanban(venda)

  const tipoVendaIconEl = (
    <TipoVendaIconCard
      venda={venda}
      tipoVendaExibicao={tipoVendaExibicao}
      exibirColunaTipoVenda={exibirColunaTipoVenda}
      exibirAcaoAlterarTipoPedido={exibirAcaoAlterarTipoPedido}
      onAbrirAlterarTipoPedido={onAbrirAlterarTipoPedido}
    />
  )

  const colunaTipoVendaIcon = tipoVendaIconEl ? (
    <div className="flex flex-shrink-0 flex-col items-center justify-start">{tipoVendaIconEl}</div>
  ) : null

  const editarProdutosBtn =
    podeEditarProdutosNaVenda && onEditarProdutos ? (
      <Tooltip title="Editar produtos do pedido">
        <button
          type="button"
          onClick={e => {
            e.stopPropagation()
            onEditarProdutos(venda)
          }}
          onDoubleClick={e => e.stopPropagation()}
          className="-my-0.5 shrink-0 rounded p-0.5 text-primary transition-colors hover:bg-primary/10"
          aria-label="Editar produtos do pedido"
        >
          <MdEdit className="h-4 w-4" />
        </button>
      </Tooltip>
    ) : null

  if (exibirMetaDeliveryKanban) {
    const previsaoDisplay = resolverPrevisaoEntregaKanbanCardDisplay(
      venda,
      timezoneAgregacao
    )

    return (
      <div className="flex gap-2 border-b border-gray-100 pb-1.5">
        <div className="min-w-0 flex-1">
          <div className="mb-0.5">
            <div className="flex items-center gap-1">
              <p className="min-w-0 truncate text-sm font-bold leading-tight text-gray-900">
                {linhaVenda}
              </p>
              {editarProdutosBtn}
            </div>
            {codigoVenda ? (
              <p className="w-full text-sm font-bold leading-tight tracking-wide text-gray-900">
                {codigoVenda}
              </p>
            ) : null}
          </div>
          {previsaoDisplay?.kind === 'agendado' ? (
            <BadgeAgendaKanban janela={previsaoDisplay.label} />
          ) : null}
          <ClienteValorBlock
            clienteNome={clienteNome}
            valorFormatado={valorFormatado}
          />
          {formaCobrancaKanban || formaPagamentoKanban ? (
            <div className="mt-0.5 flex flex-col items-start gap-1">
              {formaPagamentoKanban ? (
                <p className="text-xs text-gray-600">
                  <span className="font-medium text-gray-700">Pagamento:</span>{' '}
                  <span className="font-semibold text-gray-900">{formaPagamentoKanban}</span>
                </p>
              ) : null}
              {formaCobrancaKanban ? (
                <RotuloCobrancaKanban rotulo={formaCobrancaKanban} />
              ) : null}
            </div>
          ) : null}
          {observacaoPedidoTexto ? (
            <p className="mt-1 line-clamp-2 text-xs text-gray-600" title={observacaoPedidoTexto}>
              <span className="font-medium text-gray-700">Obs:</span> {observacaoPedidoTexto}
            </p>
          ) : null}
          <BlocoStatusFiscal venda={venda} />
        </div>
        {!ocultarIconeTipoVenda ? (
          <div className="flex flex-shrink-0 flex-col items-center gap-1 self-start">
            {tipoVendaIconEl}
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex gap-2">
      <div className="min-w-0 flex-1 border-b border-gray-100 pb-1.5">
        <div className="mb-0.5">
          <div className="flex items-center gap-1">
            <p className="min-w-0 truncate text-sm font-bold text-gray-900">
              {prefixoLinhaOrigemCard} | {linhaVenda}
            </p>
            {editarProdutosBtn}
          </div>
          {codigoVenda ? (
            <p className="w-full text-sm font-bold leading-tight tracking-wide text-gray-900">
              {codigoVenda}
            </p>
          ) : null}
        </div>
        <ClienteValorBlock
          clienteNome={clienteNome}
          valorFormatado={valorFormatado}
        />
        {observacaoPedidoTexto ? (
          <p className="mt-1 line-clamp-2 text-xs text-gray-600" title={observacaoPedidoTexto}>
            <span className="font-medium text-gray-700">Obs:</span> {observacaoPedidoTexto}
          </p>
        ) : null}
        <BlocoStatusFiscal venda={venda} />
      </div>
      {colunaTipoVendaIcon}
    </div>
  )
}
