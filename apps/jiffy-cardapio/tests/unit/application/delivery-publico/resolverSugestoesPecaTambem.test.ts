import { describe, expect, it } from 'vitest'
import {
  backendAindaNaoTemPecaTambem,
  resolverSugestoesPecaTambem,
} from '@/src/application/delivery-publico/resolverSugestoesPecaTambem'

describe('resolverSugestoesPecaTambem', () => {
  it('404/405/501 (contrato ainda não existe) viram carrossel vazio', () => {
    for (const status of [404, 405, 501]) {
      expect(backendAindaNaoTemPecaTambem(status)).toBe(true)
      expect(
        resolverSugestoesPecaTambem({
          ok: false,
          status,
          body: { error: 'Not Found' },
        })
      ).toEqual({ ok: true, produtos: [] })
    }
  })

  it('200 devolve os produtos do backend', () => {
    const produtos = [
      { id: 'p2', grupoId: 'g2', grupoIdOrigem: 'g1' },
    ]
    expect(
      resolverSugestoesPecaTambem({
        ok: true,
        status: 200,
        body: { produtos },
      })
    ).toEqual({ ok: true, produtos })
  })

  it('200 sem lista não quebra o carrinho', () => {
    expect(
      resolverSugestoesPecaTambem({ ok: true, status: 200, body: {} })
    ).toEqual({ ok: true, produtos: [] })
  })

  it('500 continua erro — não mascara falha de servidor', () => {
    expect(backendAindaNaoTemPecaTambem(500)).toBe(false)
    expect(
      resolverSugestoesPecaTambem({
        ok: false,
        status: 500,
        body: { error: 'boom' },
      })
    ).toEqual({ ok: false, status: 500 })
  })
})
