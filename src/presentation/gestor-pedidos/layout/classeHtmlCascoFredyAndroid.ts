export const CLASSE_HTML_CASCO_FREDY_ANDROID = 'fredy-casco-android'

export function aplicarClasseCascoFredyNoDocumento(ativo: boolean): void {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle(CLASSE_HTML_CASCO_FREDY_ANDROID, ativo)
}
