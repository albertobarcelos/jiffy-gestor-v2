'use client'

import { MdDeliveryDining, MdStorefront, MdTwoWheeler } from 'react-icons/md'
import { transformarParaReal } from '@/src/shared/utils/formatters'
import { OrigemCanalMark } from '@/src/presentation/components/features/origem/OrigemCanalMark'
import {
  nomeClienteCurtoKanban,
  rotuloTipoAtendimentoKanban,
  tipoAtendimentoKanban,
} from '../utils/kanbanPedidoIdentidade'
import {
  deveExibirCronometroPreparoKanban,
  relogioPedidoKanban,
  type TomTempoPedidoKanban,
} from '../utils/kanbanPedidoTempo'
import { exibirSeloCanalMarketplace } from '../utils/kanbanVendaCardViewModel'
import { classeBordaEsquerdaColunaKanban } from '../rules/vendasKanban.rules'
import type { ModoKanbanVendas } from '../KanbanModoVendasToggle'
import type { ColunaKanbanId, Venda } from '../types'
import {
  KanbanAvancarEtapaCompacto,
  pedidoPermiteAvancarEtapaKanban,
} from './KanbanAvancarEtapaCompacto'

export interface KanbanInboxCardProps {
  venda: Venda
  colunaId: ColunaKanbanId
  agoraMs: number
  slaPreparoMinutos: number
  ancoraPreparoIso?: string | null
  avancando: boolean
  onViewDetails: (venda: Venda) => void
  onAvancarEtapa: (venda: Venda, colunaAtual: ColunaKanbanId) => void
  modoKanbanVendas: ModoKanbanVendas
}

function IconeTipo({ tipo }: { tipo: ReturnType<typeof tipoAtendimentoKanban> }) {
  if (tipo === 'retirada') return <MdStorefront className="h-4 w-4" aria-hidden />
  if (tipo === 'entrega') return <MdTwoWheeler className="h-4 w-4" aria-hidden />
  return <MdDeliveryDining className="h-4 w-4" aria-hidden />
}

function classeTom(tom: TomTempoPedidoKanban): string {
  if (tom === 'atraso') return 'font-semibold text-red-600'
  if (tom === 'alerta') return 'font-semibold text-amber-700'
  return 'text-gray-500'
}

export function KanbanInboxCard({
  venda,
  colunaId,
  agoraMs,
  slaPreparoMinutos,
  ancoraPreparoIso,
  avancando,
  onViewDetails,
  onAvancarEtapa,
  modoKanbanVendas,
}: KanbanInboxCardProps) {
  const tipo = tipoAtendimentoKanban(venda.tipoAtendimento())
  const relogio = relogioPedidoKanban(venda, agoraMs, {
    colunaId,
    slaPreparoMinutos,
    ancoraPreparoIso,
  })
  const cancelada = venda.isCancelada()
  const arquivo =
    colunaId === 'FINALIZADAS' || colunaId === 'COM_FISCAL' || colunaId === 'REJEITADAS'
  const cobrar = venda.precisaConfirmarPagamentoParaFinalizar()
  const podeAvancar =
    !arquivo && !cancelada && pedidoPermiteAvancarEtapaKanban(venda, colunaId)
  const exibirCronometro = deveExibirCronometroPreparoKanban(colunaId, venda)
  const cronometroRotulo = exibirCronometro ? relogio.rotuloDecorrido : relogio.rotuloHa
  const tom = exibirCronometro ? relogio.tom : relogio.minutosAtraso ? relogio.tom : 'ok'
  const valorFormatado = transformarParaReal(venda.valorFinal)
  const seloCanal = exibirSeloCanalMarketplace(venda.origem)

  return (
    <article
      className={`flex items-stretch gap-2 rounded-2xl border border-gray-200 border-l-4 bg-white p-3 shadow-sm ${classeBordaEsquerdaColunaKanban(
        colunaId,
        modoKanbanVendas
      )} ${cancelada ? 'opacity-70' : ''}`}
    >
      <button
        type="button"
        onClick={() => onViewDetails(venda)}
        className="min-w-0 flex-1 text-left"
      >
        <p className="flex min-w-0 items-center gap-2">
          {seloCanal ? (
            <OrigemCanalMark origem={venda.origem} size={22} className="rounded" />
          ) : null}
          <span className="text-2xl font-black tabular-nums leading-none tracking-tight text-gray-950">
            {venda.numeroVenda}
          </span>
          <span className="min-w-0 truncate text-sm font-semibold text-gray-800">
            {nomeClienteCurtoKanban(venda.cliente?.nome)}
          </span>
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1">
            <IconeTipo tipo={tipo} />
            {rotuloTipoAtendimentoKanban(tipo)}
          </span>
          {cronometroRotulo ? (
            <span className={classeTom(tom)}>{cronometroRotulo}</span>
          ) : null}
          <span className="font-semibold tabular-nums text-gray-900">{valorFormatado}</span>
          {cobrar ? (
            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-950">
              Cobrar
            </span>
          ) : null}
          {cancelada ? (
            <span className="font-semibold text-red-600">Cancelado</span>
          ) : arquivo && !cancelada ? (
            <span className="font-semibold text-emerald-600">Concluído</span>
          ) : null}
        </p>
      </button>

      {podeAvancar ? (
        <div className="flex w-[6.5rem] shrink-0 items-center">
          <KanbanAvancarEtapaCompacto
            venda={venda}
            colunaAtual={colunaId}
            avancando={avancando}
            onAvancar={onAvancarEtapa}
            destaque
          />
        </div>
      ) : null}
    </article>
  )
}
