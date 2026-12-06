import { describe, expect, it } from 'vitest'
import {
  SUNMI_INNER_PRINTER_REF,
  isSunmiInnerPrinterRef,
} from '@/src/domain/estacao-impressao/sunmiInnerPrinterRef'
import { papelMmImpressoraDestino } from '@/src/application/delivery/cupomTemplateParaImpressoraDestino'

describe('sunmiInnerPrinterRef', () => {
  it('reconhece o destino interno', () => {
    expect(isSunmiInnerPrinterRef(SUNMI_INNER_PRINTER_REF)).toBe(true)
    expect(isSunmiInnerPrinterRef('  SUNMI://INNER  ')).toBe(true)
    expect(isSunmiInnerPrinterRef('tcp://192.168.0.10:9100')).toBe(false)
  })

  it('força papel 58 mm na InnerPrinter', () => {
    expect(papelMmImpressoraDestino('sunmi://inner')).toBe(58)
    expect(papelMmImpressoraDestino('tcp://10.0.0.8:9100')).toBe(80)
  })
})
