/** Limite alinhado ao backend (24h). */
export const TEMPO_PREPARO_MINUTOS_MAX = 24 * 60

/** Override do menu (se definido) → padrão do produto base. */
export function resolverTempoPreparoMinutosEfetivo(
  menuOverride: number | null | undefined,
  base: number | null | undefined
): number | null {
  if (menuOverride != null) return menuOverride
  if (base != null) return base
  return null
}

/** Converte input de formulário (vazio = não definido). */
export function parseTempoPreparoMinutosInput(raw: string): number | null | 'invalid' {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (!/^\d+$/.test(trimmed)) return 'invalid'
  const n = Number.parseInt(trimmed, 10)
  if (!Number.isFinite(n) || n < 0 || n > TEMPO_PREPARO_MINUTOS_MAX) return 'invalid'
  return n
}

export function formatTempoPreparoMinutosInput(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return ''
  return String(Math.trunc(value))
}
