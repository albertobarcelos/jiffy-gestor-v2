import { afterEach, describe, expect, it, vi } from 'vitest'
import { printDeliveryCupom } from '@/src/infrastructure/printing/printDeliveryCupom'

describe('printDeliveryCupom no Fredy Android', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('não chama o Jiffy Print em localhost', async () => {
    vi.stubGlobal('window', globalThis)
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)

    const resultado = await printDeliveryCupom(
      {
        jobId: 'venda-android',
        printerName: 'tcp://192.168.0.10:9100',
        document: { type: 'ORDER', content: [{ type: 'text', text: 'OK' }] },
      },
      { cascoAndroid: true }
    )

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(resultado.ok).toBe(false)
    expect(resultado.mensagem).toMatch(/aparelho/i)
  })
})
