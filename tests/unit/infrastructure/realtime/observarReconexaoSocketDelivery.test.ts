/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest'
import { observarReconexaoSocketDelivery } from '@/src/infrastructure/realtime/deliverySocketClient'
import type { Socket } from 'socket.io-client'

function socketFake(connected: boolean, connect = vi.fn()) {
  return { connected, connect } as unknown as Socket
}

describe('observarReconexaoSocketDelivery', () => {
  it('não chama connect se o socket ainda está ligado', () => {
    const connect = vi.fn()
    const parar = observarReconexaoSocketDelivery(socketFake(true, connect))
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
    expect(connect).not.toHaveBeenCalled()
    parar()
  })

  it('recoloca o socket no foco e na troca de visibilidade', () => {
    const connect = vi.fn()
    const parar = observarReconexaoSocketDelivery(socketFake(false, connect))
    window.dispatchEvent(new Event('focus'))
    document.dispatchEvent(new Event('visibilitychange'))
    expect(connect).toHaveBeenCalledTimes(2)
    parar()
    window.dispatchEvent(new Event('focus'))
    expect(connect).toHaveBeenCalledTimes(2)
  })
})
