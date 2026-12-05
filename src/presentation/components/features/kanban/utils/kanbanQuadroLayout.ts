import type { SuperficieQuadroPedidos } from '@/src/presentation/gestor-pedidos/superficieQuadroPedidos'

/** Abaixo disto qualquer superfície vira fila por etapa (inbox) + barra inferior. */
export const LARGURA_LAYOUT_CELULAR_PX = 768

/**
 * No Fredy, abaixo disto também é inbox (Elgin M11 = 800 CSS).
 * Windows largo (≥1024) mantém o kanban.
 */
export const LARGURA_LAYOUT_FREDY_KIOSK_PX = 1024

export type CriterioQuadroCompacto = {
  superficie: SuperficieQuadroPedidos
  /** `matchMedia('(max-width: 767px)')` */
  viewportCelular: boolean
  /** `matchMedia('(max-width: 1023px)')` */
  viewportFredyKiosk: boolean
  cascoFredyAndroid: boolean
}

/**
 * Inbox quando: celular; ou Fredy abaixo de 1024px; ou APK Android (mesmo deitado).
 * Gestor em janela 800–1023 e Fredy Windows largo continuam no kanban.
 */
export function quadroDeveSerCompacto(input: CriterioQuadroCompacto): boolean {
  if (input.viewportCelular) return true
  if (input.superficie !== 'fredy') return false
  return input.cascoFredyAndroid || input.viewportFredyKiosk
}

export type OpcoesQuadroLayout = {
  compacto?: boolean
}

/**
 * Largura do quadro: Gestor rola na horizontal; Fredy preenche a tela.
 * No celular o compacto ainda empilha se o quadro for usado; a vista padrão é a inbox.
 */
export function classesKanbanQuadroFaixa(
  superficie: SuperficieQuadroPedidos,
  opcoes: OpcoesQuadroLayout = {}
): string {
  if (opcoes.compacto) {
    return 'flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain px-2 py-2'
  }
  return superficie === 'fredy'
    ? 'flex min-h-0 flex-1 flex-col overflow-hidden px-2 py-2'
    : 'scrollbar-thin flex min-h-0 flex-1 flex-col overflow-x-auto px-2 py-2'
}

export function classesKanbanQuadroRow(
  superficie: SuperficieQuadroPedidos,
  opcoes: OpcoesQuadroLayout = {}
): string {
  if (opcoes.compacto) {
    return 'flex h-auto w-full min-w-0 flex-col gap-3 pb-1'
  }
  return superficie === 'fredy'
    ? 'flex h-full min-h-0 w-full min-w-0 flex-1 gap-3'
    : 'flex h-full min-h-0 w-max min-w-full flex-1 gap-3'
}

export function classesKanbanColunaCasco(
  superficie: SuperficieQuadroPedidos,
  opcoes: OpcoesQuadroLayout = {}
): string {
  const base =
    'flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-gray-50'
  if (opcoes.compacto) {
    return `${base} h-auto min-h-[12rem] w-full shrink-0`
  }
  return superficie === 'fredy'
    ? `${base} h-full min-w-[15rem] flex-1`
    : `${base} h-full w-80 shrink-0`
}

export function classesKanbanColunaLista(compacto: boolean): string {
  return compacto
    ? 'space-y-2 bg-gray-200 p-2.5'
    : 'scrollbar-thin min-h-0 flex-1 space-y-2 overflow-y-auto bg-gray-200 p-2.5'
}
