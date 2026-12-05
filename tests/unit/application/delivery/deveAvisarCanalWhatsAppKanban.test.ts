import { describe, expect, it } from 'vitest'
import { deveAvisarCanalWhatsAppKanban } from '@/src/application/delivery/deveAvisarCanalWhatsAppKanban'

const base = {
  quadroDelivery: true,
  snoozeAtivo: false,
  consultaOk: true,
  canal: null as const,
}

describe('deveAvisarCanalWhatsAppKanban', () => {
  it('avisa quando não há canal (404)', () => {
    expect(deveAvisarCanalWhatsAppKanban(base)).toBe(true)
  })

  it('avisa quando o canal está desconectado', () => {
    expect(
      deveAvisarCanalWhatsAppKanban({
        ...base,
        canal: { conectado: false, status: 'desconectado' },
      })
    ).toBe(true)
  })

  it('não avisa com canal conectado', () => {
    expect(
      deveAvisarCanalWhatsAppKanban({
        ...base,
        canal: { conectado: true, status: 'conectado' },
      })
    ).toBe(false)
  })

  it('não avisa enquanto o QR está conectando', () => {
    expect(
      deveAvisarCanalWhatsAppKanban({
        ...base,
        canal: { conectado: false, status: 'conectando' },
      })
    ).toBe(false)
  })

  it('não avisa se a consulta falhou ou ainda não veio', () => {
    expect(deveAvisarCanalWhatsAppKanban({ ...base, consultaOk: false })).toBe(false)
  })

  it('não avisa fora do quadro delivery (balcão) nem em snooze', () => {
    expect(deveAvisarCanalWhatsAppKanban({ ...base, quadroDelivery: false })).toBe(false)
    expect(deveAvisarCanalWhatsAppKanban({ ...base, snoozeAtivo: true })).toBe(false)
  })
})
