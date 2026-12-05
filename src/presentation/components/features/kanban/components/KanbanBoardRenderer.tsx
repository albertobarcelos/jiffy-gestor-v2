'use client'

import { DndContext, DragOverlay, type SensorDescriptor, type SensorOptions } from '@dnd-kit/core'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import { definirEntregadorKanbanCache } from '../../delivery/kanban-panels/entregadorKanbanStore'
import { KanbanColuna } from './KanbanColuna'
import { KanbanReemissaoEmLoteBar } from './KanbanReemissaoEmLoteBar'
import { KanbanVendaCard } from './KanbanVendaCard'
import { VendaCardDragPreview } from './VendaCardDragPreview'
import type { ModoKanbanVendas } from '../KanbanModoVendasToggle'
import type {
  ColunaKanbanId,
  CriterioOrdenacaoKanban,
  FiltroStatusEntreguesKanban,
  KanbanColumn,
  Venda,
} from '../types'
import type { usePedidosDeliveryKanbanColumns } from '../hooks/usePedidosDeliveryKanbanColumns'
import type { useVendasUnificadasKanbanColumns } from '../hooks/useVendasUnificadasKanbanColumns'
import type { useReemissaoFiscalEmLote } from '../hooks/useReemissaoFiscalEmLote'
import { classesKanbanQuadroFaixa, classesKanbanQuadroRow } from '../utils/kanbanQuadroLayout'
import { useAgoraKanban } from '../hooks/useAgoraKanban'
import { useTempoPreparoKanbanMinutos } from '../hooks/useTempoPreparoKanban'
import type { SuperficieQuadroPedidos } from '@/src/presentation/gestor-pedidos/superficieQuadroPedidos'

type DeliveryKanbanReturn = ReturnType<typeof usePedidosDeliveryKanbanColumns>
type BalcaoKanbanReturn = ReturnType<typeof useVendasUnificadasKanbanColumns>
type ReemissaoEmLoteReturn = ReturnType<typeof useReemissaoFiscalEmLote>

export interface KanbanBoardRendererProps {
  columns: KanbanColumn[]
  mostrarLoadingLista: boolean
  isModoDeliveryKanban: boolean
  modoKanbanVendas: ModoKanbanVendas
  sensors: SensorDescriptor<SensorOptions>[]
  draggingVenda: Venda | null
  onDragStart: (event: import('@dnd-kit/core').DragStartEvent) => void
  onDragEnd: (event: import('@dnd-kit/core').DragEndEvent) => void
  onDragCancel: () => void
  vendasPorColuna: Partial<Record<ColunaKanbanId, Venda[]>>
  getColumnTotalCount: (columnId: ColunaKanbanId) => number
  criterioOrdenacaoPorColuna: Record<ColunaKanbanId, CriterioOrdenacaoKanban>
  onCriterioOrdenacaoChange: (columnId: ColunaKanbanId, criterio: CriterioOrdenacaoKanban) => void
  filtroStatusFiscalComNf?: FiltroStatusEntreguesKanban
  onFiltroStatusFiscalComNfChange?: (
    columnId: ColunaKanbanId,
    filtro: FiltroStatusEntreguesKanban
  ) => void
  onColumnScroll: (columnId: ColunaKanbanId, event: React.UIEvent<HTMLDivElement>) => void
  deliveryKanban: DeliveryKanbanReturn
  balcaoKanban: BalcaoKanbanReturn
  acaoFiscalEmAndamentoPorVenda: Record<string, 'emitindo' | 'reemitindo'>
  avancandoEtapaIds: Record<string, boolean>
  timestampsEtapaEntregaLocal: Record<string, string>
  onViewDetails: (venda: Venda) => void
  onEditarProdutos?: (venda: Venda) => void
  onAvancarEtapa: (venda: Venda, colunaAtual: ColunaKanbanId) => void
  onEmitirNfe: (venda: Venda) => void
  onReimprimirCupomDelivery?: (
    venda: Venda,
    colunaAtual: ColunaKanbanId
  ) => void | Promise<void>
  entregadorPorVendaId: Record<string, string>
  onEntregadorAtualizado: (vendaId: string, entregadorId: string | null) => void
  nomesMeiosPagamento: Record<string, string>
  reemissaoEmLote?: ReemissaoEmLoteReturn
  superficie: SuperficieQuadroPedidos
  compacto?: boolean
}

export function KanbanBoardRenderer({
  columns,
  mostrarLoadingLista,
  isModoDeliveryKanban,
  modoKanbanVendas,
  sensors,
  draggingVenda,
  onDragStart,
  onDragEnd,
  onDragCancel,
  vendasPorColuna,
  getColumnTotalCount,
  criterioOrdenacaoPorColuna,
  onCriterioOrdenacaoChange,
  filtroStatusFiscalComNf,
  onFiltroStatusFiscalComNfChange,
  onColumnScroll,
  deliveryKanban,
  balcaoKanban,
  acaoFiscalEmAndamentoPorVenda,
  avancandoEtapaIds,
  timestampsEtapaEntregaLocal,
  onViewDetails,
  onEditarProdutos,
  onAvancarEtapa,
  onEmitirNfe,
  onReimprimirCupomDelivery,
  entregadorPorVendaId,
  onEntregadorAtualizado,
  nomesMeiosPagamento,
  reemissaoEmLote,
  superficie,
  compacto = false,
}: KanbanBoardRendererProps) {
  const agoraMs = useAgoraKanban(1000)
  const slaPreparoMinutos = useTempoPreparoKanbanMinutos()
  return (
    <div className={classesKanbanQuadroFaixa(superficie, { compacto })}>
      {mostrarLoadingLista ? (
        <div className="flex h-full min-h-[200px] items-center justify-center">
          <JiffyLoading />
        </div>
      ) : (
        <div className={compacto ? 'flex w-full flex-col' : 'flex min-h-0 flex-1 flex-col'}>
          <DndContext
            sensors={sensors}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragCancel={onDragCancel}
          >
            <div className={classesKanbanQuadroRow(superficie, { compacto })}>
            {columns.map(column => {
              const colId = column.id as ColunaKanbanId
              const columnTotalCount = getColumnTotalCount(colId)
              const columnVendas = vendasPorColuna[colId] ?? []

              return (
                <KanbanColuna
                  key={column.id}
                  column={column}
                  superficie={superficie}
                  compacto={compacto}
                  count={columnTotalCount}
                  criterioOrdenacao={criterioOrdenacaoPorColuna[colId] ?? 'data'}
                  onCriterioOrdenacaoChange={onCriterioOrdenacaoChange}
                  filtroStatusFiscal={
                    isModoDeliveryKanban && colId === 'FINALIZADAS'
                      ? filtroStatusFiscalComNf
                      : undefined
                  }
                  onFiltroStatusFiscalChange={
                    isModoDeliveryKanban && colId === 'FINALIZADAS'
                      ? onFiltroStatusFiscalComNfChange
                      : undefined
                  }
                  onColumnScroll={onColumnScroll}
                  columnRodape={
                    colId === 'REJEITADAS' &&
                    reemissaoEmLote?.exibirBarraReemissaoEmLote ? (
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
                    ) : undefined
                  }
                  columnFooter={
                    isModoDeliveryKanban &&
                    deliveryKanban.columnStates[colId]?.isFetchingNextPage ? (
                      <p className="py-2 text-center text-xs text-gray-500">
                        Carregando mais vendas…
                      </p>
                    ) : !isModoDeliveryKanban &&
                      balcaoKanban.columnStates[colId as keyof typeof balcaoKanban.columnStates]
                        ?.isFetchingNextPage ? (
                      <p className="py-2 text-center text-xs text-gray-500">
                        Carregando mais vendas…
                      </p>
                    ) : undefined
                  }
                >
                  {columnVendas.map((venda: Venda) => (
                    <KanbanVendaCard
                      key={venda.id}
                      venda={venda}
                      column={column}
                      modoKanbanVendas={modoKanbanVendas}
                      acaoFiscalEmAndamentoPorVenda={acaoFiscalEmAndamentoPorVenda}
                      avancandoEtapaIds={avancandoEtapaIds}
                      timestampsEtapaEntregaLocal={timestampsEtapaEntregaLocal}
                      agoraMs={agoraMs}
                      slaPreparoMinutos={slaPreparoMinutos}
                      onViewDetails={onViewDetails}
                      onEditarProdutos={onEditarProdutos}
                      onAvancarEtapa={onAvancarEtapa}
                      onEmitirNfe={onEmitirNfe}
                      onReimprimirCupomDelivery={onReimprimirCupomDelivery}
                      entregadorVinculadoId={
                        entregadorPorVendaId[venda.id] ?? venda.entregador?.id ?? null
                      }
                      onEntregadorAtualizado={(vendaId, entregadorId) => {
                        definirEntregadorKanbanCache(vendaId, entregadorId)
                        onEntregadorAtualizado(vendaId, entregadorId)
                      }}
                      nomesMeiosPagamento={nomesMeiosPagamento}
                    />
                  ))}
                </KanbanColuna>
              )
            })}
          </div>
          <DragOverlay dropAnimation={null}>
            {draggingVenda ? <VendaCardDragPreview venda={draggingVenda} /> : null}
          </DragOverlay>
        </DndContext>
        </div>
      )}
    </div>
  )
}
