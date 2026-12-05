'use client'

import { useEffect, useRef, useState } from 'react'
import { FormControl, MenuItem, Select } from '@mui/material'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import { contarPendenciasExpedicao } from '../utils/kanbanExpedicaoLayout'
import { resolverEtapaInboxSelecionada } from '../utils/kanbanInboxLayout'
import { OPCOES_FILTRO_STATUS_ENTREGUES } from '../utils/kanbanDeliveryColumnConfig'
import { useAgoraKanban } from '../hooks/useAgoraKanban'
import { useTempoPreparoKanbanMinutos } from '../hooks/useTempoPreparoKanban'
import type { ColunaKanbanId, FiltroStatusEntreguesKanban } from '../types'
import type { KanbanBoardRendererProps } from './KanbanBoardRenderer'
import { KanbanInboxAbas, KanbanInboxFiltroBotao } from './KanbanInboxAbas'
import { KanbanInboxCard } from './KanbanInboxCard'
import { KanbanReemissaoEmLoteBar } from './KanbanReemissaoEmLoteBar'
import { LojaAbertaToggle } from '@/src/presentation/components/features/delivery/LojaAbertaToggle'

export type KanbanInboxAcoes = {
  filtrosVisiveis: boolean
  filtrosAtivos: boolean
  onToggleFiltros: () => void
  mostrarAtivacaoLoja: boolean
}

export function KanbanInboxRenderer({
  inboxAcoes,
  ...props
}: KanbanBoardRendererProps & { inboxAcoes?: KanbanInboxAcoes }) {
  const {
    columns,
    mostrarLoadingLista,
    isModoDeliveryKanban,
    modoKanbanVendas,
    vendasPorColuna,
    getColumnTotalCount,
    filtroStatusFiscalComNf,
    onFiltroStatusFiscalComNfChange,
    onColumnScroll,
    deliveryKanban,
    balcaoKanban,
    avancandoEtapaIds,
    timestampsEtapaEntregaLocal,
    onViewDetails,
    onAvancarEtapa,
    reemissaoEmLote,
  } = props
  const agoraMs = useAgoraKanban(1000)
  const slaPreparoMinutos = useTempoPreparoKanbanMinutos()
  const [etapaId, setEtapaId] = useState<string | null>(null)
  const jaEscolheu = useRef(false)
  const colunasAindaCarregando = columns.some(coluna => {
    const id = coluna.id as ColunaKanbanId
    if (isModoDeliveryKanban) {
      return Boolean(deliveryKanban.columnStates[id]?.isLoading)
    }
    return Boolean(
      balcaoKanban.columnStates[id as keyof typeof balcaoKanban.columnStates]?.isLoading
    )
  })

  useEffect(() => {
    const resolvido = resolverEtapaInboxSelecionada({
      etapaAtual: etapaId,
      colunas: columns,
      quantidade: id => getColumnTotalCount(id as ColunaKanbanId),
      carregando: mostrarLoadingLista || colunasAindaCarregando,
      jaEscolheu: jaEscolheu.current,
    })
    jaEscolheu.current = resolvido.travar
    if (resolvido.etapaId !== etapaId) setEtapaId(resolvido.etapaId)
  }, [
    columns,
    colunasAindaCarregando,
    etapaId,
    getColumnTotalCount,
    mostrarLoadingLista,
  ])

  const colunaAtiva = columns.find(coluna => coluna.id === etapaId) ?? columns[0] ?? null
  const colId = (colunaAtiva?.id ?? 'EM_PREPARO') as ColunaKanbanId
  const vendas = colunaAtiva ? (vendasPorColuna[colId] ?? []) : []
  const carregandoMais = isModoDeliveryKanban
    ? Boolean(deliveryKanban.columnStates[colId]?.isFetchingNextPage)
    : Boolean(
        balcaoKanban.columnStates[colId as keyof typeof balcaoKanban.columnStates]
          ?.isFetchingNextPage
      )

  const abas = (
    <KanbanInboxAbas
      colunas={columns}
      etapaId={colunaAtiva?.id ?? null}
      contagem={id => getColumnTotalCount(id as ColunaKanbanId)}
      pendencias={id =>
        id === 'FINALIZADAS'
          ? 0
          : contarPendenciasExpedicao(vendasPorColuna[id as ColunaKanbanId] ?? [], agoraMs)
      }
      onSelecionar={id => {
        jaEscolheu.current = true
        setEtapaId(id)
      }}
      acaoDireita={
        inboxAcoes ? (
          <div className="flex items-center gap-1">
            {inboxAcoes.mostrarAtivacaoLoja ? (
              <LojaAbertaToggle mostrarRotulo={false} variante="casco" />
            ) : null}
            <KanbanInboxFiltroBotao
              aberto={inboxAcoes.filtrosVisiveis}
              ativo={inboxAcoes.filtrosAtivos}
              onToggle={inboxAcoes.onToggleFiltros}
            />
          </div>
        ) : undefined
      }
    />
  )

  if (mostrarLoadingLista && vendas.length === 0) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {abas}
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <JiffyLoading />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      {abas}

      {isModoDeliveryKanban &&
      colId === 'FINALIZADAS' &&
      filtroStatusFiscalComNf &&
      onFiltroStatusFiscalComNfChange ? (
        <div className="flex justify-end px-3 pb-1 pt-1">
          <FormControl size="small" sx={{ minWidth: 118 }}>
            <Select
              value={filtroStatusFiscalComNf}
              onChange={e =>
                onFiltroStatusFiscalComNfChange(
                  colId,
                  e.target.value as FiltroStatusEntreguesKanban
                )
              }
              sx={{ height: 32, fontSize: 13, borderRadius: '10px' }}
              aria-label="Filtrar entregues"
            >
              {OPCOES_FILTRO_STATUS_ENTREGUES.map(opcao => (
                <MenuItem key={opcao.value} value={opcao.value}>
                  {opcao.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </div>
      ) : null}

      <div
        id="kanban-inbox-lista"
        role="tabpanel"
        className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-2 pb-2 pt-1"
        onScroll={event => onColumnScroll(colId, event)}
      >
        {vendas.length === 0 ? (
          <p className="px-3 py-16 text-center text-sm text-gray-400">
            {colunaAtiva?.placeholder ?? 'Nenhum pedido nesta etapa.'}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {vendas.map(venda => (
              <li key={venda.id}>
                <KanbanInboxCard
                  venda={venda}
                  colunaId={colId}
                  agoraMs={agoraMs}
                  slaPreparoMinutos={slaPreparoMinutos}
                  ancoraPreparoIso={timestampsEtapaEntregaLocal[venda.id]}
                  avancando={Boolean(avancandoEtapaIds[venda.id])}
                  onViewDetails={onViewDetails}
                  onAvancarEtapa={onAvancarEtapa}
                  modoKanbanVendas={modoKanbanVendas}
                />
              </li>
            ))}
          </ul>
        )}
        {carregandoMais ? (
          <p className="py-3 text-center text-xs text-gray-500">Carregando mais vendas…</p>
        ) : null}
      </div>

      {colId === 'REJEITADAS' && reemissaoEmLote?.exibirBarraReemissaoEmLote ? (
        <KanbanReemissaoEmLoteBar
          totalElegiveis={reemissaoEmLote.totalElegiveisVisiveis}
          progresso={reemissaoEmLote.progresso}
          intervaloSegundos={reemissaoEmLote.intervaloSegundos}
          confirmacaoAberta={reemissaoEmLote.confirmacaoAberta}
          onConfirmacaoAbertaChange={reemissaoEmLote.setConfirmacaoAberta}
          onIniciar={reemissaoEmLote.iniciar}
          onConfirmarInicio={reemissaoEmLote.confirmarInicio}
          onPausar={reemissaoEmLote.pausar}
          onRetomar={reemissaoEmLote.retomar}
          onParar={reemissaoEmLote.parar}
          onEncerrarResumo={reemissaoEmLote.encerrarResumo}
        />
      ) : null}
    </div>
  )
}
