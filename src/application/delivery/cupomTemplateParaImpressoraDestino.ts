import { mergeCupomTemplate } from '@/src/application/delivery/cupomPrintLayout'
import { isSunmiInnerPrinterRef } from '@/src/domain/estacao-impressao/sunmiInnerPrinterRef'
import type { DeliveryCupomTemplateConfig } from '@/src/shared/types/deliveryCupomTemplate'

export function papelMmImpressoraDestino(printerName: string): 58 | 80 {
  return isSunmiInnerPrinterRef(printerName) ? 58 : 80
}

/** InnerPrinter Sunmi é 58 mm; o resto segue o template da loja. */
export function cupomTemplateParaImpressoraDestino(
  template: DeliveryCupomTemplateConfig | undefined,
  printerName: string
): DeliveryCupomTemplateConfig {
  const base = mergeCupomTemplate(template)
  if (papelMmImpressoraDestino(printerName) === 58) {
    return { ...base, larguraMm: 58 }
  }
  return base
}
