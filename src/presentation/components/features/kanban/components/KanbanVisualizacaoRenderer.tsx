'use client'

import type { ModoVisualizacaoKanban } from '../utils/kanbanModoVisualizacao'
import { KanbanBoardRenderer, type KanbanBoardRendererProps } from './KanbanBoardRenderer'
import { KanbanExpedicaoRenderer } from './KanbanExpedicaoRenderer'
import { KanbanInboxRenderer, type KanbanInboxAcoes } from './KanbanInboxRenderer'
import { KanbanListaRenderer } from './KanbanListaRenderer'

export interface KanbanVisualizacaoRendererProps extends KanbanBoardRendererProps {
  modoVisualizacao: ModoVisualizacaoKanban
  inboxAcoes?: KanbanInboxAcoes
}

export function KanbanVisualizacaoRenderer({
  modoVisualizacao,
  compacto,
  inboxAcoes,
  ...boardProps
}: KanbanVisualizacaoRendererProps) {
  if (compacto) {
    return <KanbanInboxRenderer {...boardProps} compacto inboxAcoes={inboxAcoes} />
  }
  if (modoVisualizacao === 'expedicao') {
    return <KanbanExpedicaoRenderer {...boardProps} />
  }
  if (modoVisualizacao === 'lista') {
    return <KanbanListaRenderer {...boardProps} />
  }
  return <KanbanBoardRenderer {...boardProps} />
}
