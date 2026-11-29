import { describe, expect, it } from 'vitest'
import {
  formatTcpPrinterRef,
  isTcpPrinterRef,
  parseTcpPrinterRef,
} from '@/src/domain/estacao-impressao/tcpPrinterRef'

describe('tcpPrinterRef', () => {
  it('reconhece tcp://host:porta', () => {
    expect(parseTcpPrinterRef('tcp://192.168.1.50:9100')).toEqual({
      host: '192.168.1.50',
      port: 9100,
    })
    expect(isTcpPrinterRef('tcp://192.168.1.50:9100')).toBe(true)
  })

  it('assume porta 9100 para IP puro', () => {
    expect(parseTcpPrinterRef('192.168.1.50')).toEqual({ host: '192.168.1.50', port: 9100 })
  })

  it('formata referência tcp', () => {
    expect(formatTcpPrinterRef('10.0.0.8', 9107)).toBe('tcp://10.0.0.8:9107')
  })

  it('não trata prefixo tcp:// vazio ou IP inválido como impressora de rede', () => {
    expect(isTcpPrinterRef('tcp://')).toBe(false)
    expect(parseTcpPrinterRef('tcp://')).toBeNull()
    expect(parseTcpPrinterRef('999.1.1.1')).toBeNull()
    expect(parseTcpPrinterRef('tcp://192.168.1.300:9100')).toBeNull()
    expect(parseTcpPrinterRef('192.168.1.0001')).toBeNull()
    expect(isTcpPrinterRef('EPSON TM-T20')).toBe(false)
  })
})
