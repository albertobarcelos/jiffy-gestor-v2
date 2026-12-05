const IGNORAR_DIGITACAO = 'input, textarea, [contenteditable="true"]'
const ALVO_CLIQUE =
  'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], summary, select, label, [data-haptico], .cursor-pointer'

export type PonteHapticoFredy = {
  vibrarLeve?: () => void
}

type AlvoComClosest = {
  closest: (seletor: string) => unknown
}

export function alvoCliqueDeveVibrar(alvo: EventTarget | AlvoComClosest | null): boolean {
  if (!alvo || typeof (alvo as AlvoComClosest).closest !== 'function') return false
  const el = alvo as AlvoComClosest
  if (el.closest(IGNORAR_DIGITACAO)) return false
  return Boolean(el.closest(ALVO_CLIQUE))
}

export function instalarToqueHapticoFredyAndroid(ponte: PonteHapticoFredy | null): () => void {
  if (typeof document === 'undefined') return () => undefined
  if (!ponte || typeof ponte.vibrarLeve !== 'function') return () => undefined

  const noClique = (evento: Event) => {
    if (!alvoCliqueDeveVibrar(evento.target)) return
    try {
      ponte.vibrarLeve?.()
    } catch {
      /* casco antigo sem vibrarLeve */
    }
  }

  document.addEventListener('click', noClique, true)
  return () => document.removeEventListener('click', noClique, true)
}
