import { describe, expect, it } from 'vitest'
import { offsetsPaginasEntregadoresCadastro } from '@/src/application/entregadores/offsetsPaginasEntregadoresCadastro'

describe('offsetsPaginasEntregadoresCadastro', () => {
  it('não pede mais páginas sem hasNext', () => {
    expect(
      offsetsPaginasEntregadoresCadastro({
        hasNext: false,
        count: 250,
        itemsLength: 100,
        limit: 100,
      })
    ).toEqual([])
  })

  it('monta offsets até o count quando há próxima página', () => {
    expect(
      offsetsPaginasEntregadoresCadastro({
        hasNext: true,
        count: 250,
        itemsLength: 100,
        limit: 100,
      })
    ).toEqual([100, 200])
  })

  it('pede ao menos mais uma página se hasNext e o count veio curto', () => {
    expect(
      offsetsPaginasEntregadoresCadastro({
        hasNext: true,
        count: 100,
        itemsLength: 100,
        limit: 100,
      })
    ).toEqual([100])
  })
})
