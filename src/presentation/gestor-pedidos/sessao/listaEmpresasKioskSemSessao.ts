import { stripGestaoEmpresaSlugFromPath } from '@/src/shared/utils/gestaoRoutes'
import { PEDIDOS_PATH } from '../constantes'

/** Sem cookie de sessão a lista do Flow não pode ficar no GIF — manda ao login. */
export function listaEmpresasKioskSemSessaoDeveIrAoLogin(
  pathname: string,
  temCookieSessao: boolean
): boolean {
  const path = stripGestaoEmpresaSlugFromPath(String(pathname).split('?')[0] || '')
  if (path !== `${PEDIDOS_PATH}/empresas`) return false
  return !temCookieSessao
}
