/** Destino da térmica embutida Sunmi no Fredy Android. Sem IP. */
export const SUNMI_INNER_PRINTER_REF = 'sunmi://inner'

export function isSunmiInnerPrinterRef(ref: string): boolean {
  return ref.trim().toLowerCase() === SUNMI_INNER_PRINTER_REF
}
