import { pedidoVeioDoFredyAndroid } from '@/src/domain/casco/identificarCascoFredy'

type JanelaFredyAndroid = Window & {
  __JIFFY_FREDY_ANDROID__?: unknown
  FredyAndroid?: { imprimirJob?: unknown }
}

function janelaFredyAndroid(): JanelaFredyAndroid | null {
  if (typeof window === 'undefined') return null
  return window as JanelaFredyAndroid
}

export function ponteFredyAndroidDisponivel(): boolean {
  const w = janelaFredyAndroid()
  if (!w) return false
  return typeof w.FredyAndroid?.imprimirJob === 'function'
}

/**
 * WebView do APK Kotlin. O `.exe` tem `Fredy/` sem Android.
 * O Chrome no telefone tem Android sem `Fredy/`.
 */
export function estaNoFredyAndroid(): boolean {
  const w = janelaFredyAndroid()
  if (!w) return false
  if (w.__JIFFY_FREDY_ANDROID__ === true) return true
  if (ponteFredyAndroidDisponivel()) return true
  return pedidoVeioDoFredyAndroid(w.navigator.userAgent)
}
