import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { trackPecaTambemEvent } from '@/src/presentation/components/features/delivery-publico/shared/utils/pecaTambemTracking'

describe('pecaTambemTracking', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('backend ainda não tem peca-tambem/eventos'))
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('404/rede no tracking não rejeita — checkout segue', async () => {
    expect(() =>
      trackPecaTambemEvent('loja', { tipoEvento: 'CLIQUE', produtoId: 'p1' })
    ).not.toThrow()
    await vi.runAllTimersAsync()
    expect(fetch).toHaveBeenCalled()
  })
})
