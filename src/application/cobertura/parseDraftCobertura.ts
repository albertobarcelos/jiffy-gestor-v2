export function parseTaxaDraftCobertura(bruto: string): number | null {
  const valor = Number(bruto.replace(',', '.').trim())
  if (!Number.isFinite(valor) || valor < 0) return null
  return valor
}

export function parsePrazoDraftCobertura(bruto: string): number | null {
  const minutos = Number(String(bruto).replace(',', '.').trim())
  if (!Number.isFinite(minutos) || minutos < 0 || !Number.isInteger(minutos)) return null
  return minutos
}

export function ativoCoberturaPendente(draft: boolean | undefined, atual: boolean): boolean {
  return draft !== undefined && draft !== atual
}

export function nomeAreaCoberturaPendente(
  draft: string | undefined,
  atual: string | null
): boolean {
  if (draft === undefined) return false
  return draft.trim() !== (atual ?? '').trim()
}
