'use client'

import { KanbanToolbar } from './components/KanbanToolbar'
import { KanbanModaisRenderer } from './components/KanbanModaisRenderer'
import { KanbanVisualizacaoRenderer } from './components/KanbanVisualizacaoRenderer'
import { AvisoCanalWhatsAppKanbanHost } from './components/AvisoCanalWhatsAppKanbanHost'
import { KanbanBarraAcoesCelular } from './components/KanbanBarraAcoesCelular'
import { useKanbanOrchestrator } from './hooks/useKanbanOrchestrator'
import { useQuadroCompacto } from './hooks/useQuadroCompacto'
import { kanbanToolbarTemFiltroAtivo } from './utils/kanbanToolbarTemFiltroAtivo'

/**
 * Ponto de entrada do quadro Kanban (balcão + delivery).
 * Composição pura: lógica no useKanbanOrchestrator, UI nos renderers.
 */
export function VendasKanban() {
  const { toolbarProps, boardProps, modaisProps, modoVisualizacao } = useKanbanOrchestrator()
  const compacto = useQuadroCompacto()
  const isModoDelivery = toolbarProps.modoKanbanVendas === 'delivery'
  const inboxAcoes = compacto
    ? {
        filtrosVisiveis: toolbarProps.filtrosVisiveisMobile,
        filtrosAtivos: kanbanToolbarTemFiltroAtivo({
          isModoDelivery,
          searchInput: toolbarProps.searchInput,
          origemFilter: toolbarProps.origemFilter,
          tipoCanalFilter: toolbarProps.tipoCanalFilter,
          tipoEntregaFilter: toolbarProps.tipoEntregaFilter,
          terminalFilter: toolbarProps.terminalFilter,
          colunaKanbanFiltro: toolbarProps.colunaKanbanFiltro ?? '',
          periodoPreset: toolbarProps.periodoPreset,
        }),
        onToggleFiltros: toolbarProps.onToggleFiltrosMobile,
        mostrarAtivacaoLoja: isModoDelivery && toolbarProps.superficie !== 'fredy',
      }
    : undefined

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden bg-gray-50">
      <KanbanToolbar {...toolbarProps} compacto={compacto} />
      <KanbanVisualizacaoRenderer
        modoVisualizacao={modoVisualizacao}
        {...boardProps}
        compacto={compacto}
        inboxAcoes={inboxAcoes}
      />
      {compacto ? (
        <KanbanBarraAcoesCelular
          isModoDelivery={toolbarProps.modoKanbanVendas === 'delivery'}
          caixaAberta={toolbarProps.caixaAberta}
          onAbrirNovoPedido={toolbarProps.onAbrirNovoPedido}
          onAbrirCaixaEstacao={toolbarProps.onAbrirCaixaEstacao}
          onAbrirConfiguracoes={toolbarProps.onAbrirConfiguracoesDelivery}
        />
      ) : null}
      <KanbanModaisRenderer {...modaisProps} />
      {isModoDelivery && toolbarProps.superficie !== 'fredy' ? (
        <AvisoCanalWhatsAppKanbanHost />
      ) : null}
    </div>
  )
}
