import { describe, expect, it } from 'vitest'
import {
  formatTcpPrinterRef,
  isTcpPrinterRef,
  parseTcpPrinterRef,
  portaTcpValida,
  refTcpEmEdicao,
  sanitizarRascunhoIpv4,
  sanitizarRascunhoPorta,
  vinculoFisicoIncompativelComApk,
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

  it('respeita porta diferente de 9100', () => {
    expect(parseTcpPrinterRef('tcp://10.0.0.8:9101')).toEqual({ host: '10.0.0.8', port: 9101 })
    expect(parseTcpPrinterRef('192.168.0.10:4000')).toEqual({ host: '192.168.0.10', port: 4000 })
    expect(isTcpPrinterRef('tcp://10.0.0.8:9101')).toBe(true)
  })

  it('sanitiza rascunho de porta sem forçar 9100', () => {
    expect(sanitizarRascunhoPorta('9a1b01')).toBe('9101')
    expect(portaTcpValida('9101')).toBe(9101)
    expect(portaTcpValida('0')).toBeNull()
    expect(portaTcpValida('')).toBeNull()
  })

  it('sanitiza rascunho de IPv4 sem perder ponto intermediário', () => {
    expect(sanitizarRascunhoIpv4('192.168.0.')).toBe('192.168.0.')
    expect(sanitizarRascunhoIpv4('192.168.0.1')).toBe('192.168.0.1')
    expect(sanitizarRascunhoIpv4('abc192.168.0.10xyz')).toBe('192.168.0.10')
  })

  it('não apaga rascunho tcp:// incompleto no APK', () => {
    expect(refTcpEmEdicao('tcp://192.168.0.:9100')).toBe(true)
    expect(isTcpPrinterRef('tcp://192.168.0.:9100')).toBe(false)
    expect(vinculoFisicoIncompativelComApk('tcp://192.168.0.:9100')).toBe(false)
    expect(vinculoFisicoIncompativelComApk('EPSON TM-T20')).toBe(true)
    expect(vinculoFisicoIncompativelComApk('tcp://192.168.0.10:9100')).toBe(false)
    expect(vinculoFisicoIncompativelComApk('sunmi://inner')).toBe(false)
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
