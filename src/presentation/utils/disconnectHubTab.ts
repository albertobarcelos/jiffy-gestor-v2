import { SESSION_STORAGE_HUB_LOGOUT_SELF } from '@/src/shared/constants/sessionCoordinator'
import { kioskNesteBrowser } from '@/src/presentation/gestor-pedidos/kiosk/isKioskGestorPedidos'
import { urlLoginDaSessaoAtual } from '@/src/presentation/gestor-pedidos/sessao/pathsGestorSessao'

type DisconnectHubOpts = {
  logoutHub: () => Promise<void>
}

/**
 * Logout do hub (identidade): remove cookie + estado; sincroniza outras guias via persist.
 * Fredy / kiosk vai direto ao `/login?gestor` (sem close nem atraso).
 * No ERP web tenta `window.close()`; se o browser não fechar, fallback `/login`.
 */
export async function disconnectHubTab({ logoutHub }: DisconnectHubOpts): Promise<void> {
  try {
    sessionStorage.setItem(SESSION_STORAGE_HUB_LOGOUT_SELF, '1')
  } catch {
    /* noop */
  }

  const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
  const irDiretoAoLoginFredy = kioskNesteBrowser(pathname)
  const dest = urlLoginDaSessaoAtual()

  try {
    await logoutHub()
  } catch (e) {
    console.error('disconnectHubTab:', e)
  }

  try {
    sessionStorage.removeItem(SESSION_STORAGE_HUB_LOGOUT_SELF)
  } catch {
    /* noop */
  }

  if (irDiretoAoLoginFredy) {
    window.location.assign(dest)
    return
  }

  try {
    window.close()
  } catch {
    /* noop */
  }

  window.setTimeout(() => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      window.location.assign(dest)
    }
  }, 250)
}
