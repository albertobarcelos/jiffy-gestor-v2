import { describe, expect, it } from 'vitest'
import {
  HTTP_RETRY_429_TENTATIVAS,
  atrasoRetry429Ms,
  comRetry429,
  ehErro429,
} from '@/src/application/shared/retryHttp429'

describe('comRetry429', () => {
  it('reconhece 429 e calcula atraso crescente até o teto', () => {
    expect(ehErro429({ status: 429 })).toBe(true)
    expect(ehErro429({ status: 500 })).toBe(false)
    expect(atrasoRetry429Ms(0)).toBe(250)
    expect(atrasoRetry429Ms(1)).toBe(500)
    expect(atrasoRetry429Ms(2)).toBe(1000)
  })

  it('repete só no 429 e devolve o valor na tentativa que passa', async () => {
    let chamadas = 0
    const valor = await comRetry429(
      async () => {
        chamadas += 1
        if (chamadas < 3) {
          throw { status: 429 }
        }
        return 'ok'
      },
      async () => undefined
    )

    expect(valor).toBe('ok')
    expect(chamadas).toBe(HTTP_RETRY_429_TENTATIVAS)
  })

  it('não repete erro que não é 429', async () => {
    let chamadas = 0
    await expect(
      comRetry429(async () => {
        chamadas += 1
        throw { status: 500 }
      }, async () => undefined)
    ).rejects.toEqual({ status: 500 })
    expect(chamadas).toBe(1)
  })
})
