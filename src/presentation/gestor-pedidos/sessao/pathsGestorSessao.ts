import { HUB_PATH } from '@/src/shared/constants/hubRoutes'
import { buildGestaoPath, parseEmpresaSlugFromPath } from '@/src/shared/utils/gestaoRoutes'
import { getEmpresaSlugParam } from '@/src/shared/utils/tabSession'
import { PEDIDOS_PATH, PEDIDOS_WHATSAPP_PATH, QUERY_GESTOR } from '../constantes'
import {
  estaNoAppJiffyFlow,
  isRotaCascoFlowExclusivo,
  isSinalKioskGestorPedidos,
} from '../kiosk/isKioskGestorPedidos'
import { resolverSuperficieExpedicao } from '@/src/application/expedicao/app/detectarSuperficieExpedicao'
import { pathEscolherEmpresaExpedicao, pathLoginExpedicao } from '@/src/presentation/expedicao/sessao/pathsExpedicao'

function superficieExpedicaoDoBrowser(search?: string): 'app' | 'bancada' | null {
  if (typeof window === 'undefined') return null
  return resolverSuperficieExpedicao({
    pathname: window.location.pathname,
    search: search ?? window.location.search,
    host: window.location.host,
  })
}

export function lerSinalGestorDoBrowser(): { hasTauri: boolean; search: string } {
  if (typeof window === 'undefined') {
    return { hasTauri: false, search: '' }
  }
  return {
    hasTauri: estaNoAppJiffyFlow(),
    search: window.location.search,
  }
}

export function pathLoginComSinalGestor(sinal: {
  hasTauri: boolean
  search?: string
  pathname?: string
}): string {
  const expedicao = superficieExpedicaoDoBrowser(sinal.search)
  if (expedicao) return pathLoginExpedicao(expedicao)
  const pathname =
    sinal.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '')
  if (isSinalKioskGestorPedidos(sinal) || isRotaCascoFlowExclusivo(pathname)) {
    return `/login?${QUERY_GESTOR}`
  }
  return '/login'
}

export function pathHubComSinalGestor(sinal: {
  hasTauri: boolean
  search?: string
}): string {
  const expedicao = superficieExpedicaoDoBrowser(sinal.search)
  if (expedicao) return pathEscolherEmpresaExpedicao(expedicao)
  /** Windows / `?gestor`: nunca Minhas Empresas. */
  return isSinalKioskGestorPedidos(sinal) ? pathEscolherEmpresaKiosk() : HUB_PATH
}

/** Quadro sem slug: o drop da toolbar escolhe a empresa. */
export function pathQuadroKiosk(): string {
  return `${PEDIDOS_PATH}?${QUERY_GESTOR}`
}

/** Lista de empresas só do Jiffy Flow. O hub web não usa esta rota. */
export function pathEscolherEmpresaKiosk(): string {
  return `${PEDIDOS_PATH}/empresas?${QUERY_GESTOR}`
}

export function pathPedidosGestor(empParam: string): string {
  return buildGestaoPath(empParam, `${PEDIDOS_PATH}?${QUERY_GESTOR}`)
}

export function pathWhatsAppKiosk(): string {
  const modulo = `${PEDIDOS_WHATSAPP_PATH}?${QUERY_GESTOR}`
  if (typeof window === 'undefined') return modulo
  const slug = parseEmpresaSlugFromPath(window.location.pathname) ?? getEmpresaSlugParam()
  return slug ? buildGestaoPath(slug, modulo) : modulo
}

export function pathQuadroDaSessaoAtual(): string {
  if (typeof window === 'undefined') return pathQuadroKiosk()
  const slug = parseEmpresaSlugFromPath(window.location.pathname) ?? getEmpresaSlugParam()
  return slug ? pathPedidosGestor(slug) : pathQuadroKiosk()
}

export function urlLoginDaSessaoAtual(): string {
  return pathLoginComSinalGestor(lerSinalGestorDoBrowser())
}

export function urlHubDaSessaoAtual(): string {
  return pathHubComSinalGestor(lerSinalGestorDoBrowser())
}

function normalizarSearch(search: string): string {
  const p = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  p.sort()
  const s = p.toString()
  return s ? `?${s}` : ''
}

/** Compara path + query para não recarregar a mesma rota (loop no `/login?gestor`). */
export function mesmaRotaLocal(
  atual: { pathname: string; search: string },
  dest: string,
  origin = 'http://localhost'
): boolean {
  const next = new URL(dest, origin)
  return (
    atual.pathname === next.pathname &&
    normalizarSearch(atual.search) === normalizarSearch(next.search)
  )
}

export function estaNaMesmaRotaLocal(dest: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    return mesmaRotaLocal(
      { pathname: window.location.pathname, search: window.location.search },
      dest,
      window.location.origin
    )
  } catch {
    return false
  }
}

/** Só navega se ainda não estiver no login desta sessão (kiosk ou browser). */
export function irParaLoginDaSessaoAtual(modo: 'replace' | 'assign' = 'replace'): void {
  const dest = urlLoginDaSessaoAtual()
  if (estaNaMesmaRotaLocal(dest)) return
  if (modo === 'assign') {
    window.location.assign(dest)
    return
  }
  window.location.replace(dest)
}
