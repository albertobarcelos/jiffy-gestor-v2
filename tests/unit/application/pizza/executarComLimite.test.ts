import { describe, expect, it } from 'vitest'
import {
  PIZZA_CADASTRO_CONCORRENCIA,
  mapearComLimite,
} from '@/src/application/pizza/executarComLimite'

describe('mapearComLimite', () => {
  it('nao dispara mais tarefas simultaneas que o teto', async () => {
    let emVoo = 0
    let pico = 0

    const resultados = await mapearComLimite(
      [1, 2, 3, 4, 5, 6, 7, 8],
      async valor => {
        emVoo += 1
        pico = Math.max(pico, emVoo)
        await Promise.resolve()
        emVoo -= 1
        return valor * 10
      },
      4
    )

    expect(pico).toBeLessThanOrEqual(PIZZA_CADASTRO_CONCORRENCIA)
    expect(pico).toBe(4)
    expect(resultados).toEqual([10, 20, 30, 40, 50, 60, 70, 80])
  })

  it('retorna lista vazia sem disparar trabalho', async () => {
    const resultados = await mapearComLimite([], async () => 1)
    expect(resultados).toEqual([])
  })
})
