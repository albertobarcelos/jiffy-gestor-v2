import { describe, expect, it } from 'vitest'
import type { LoginEmpresaSnapshot } from '@/src/domain/types/LoginEmpresaSnapshot'
import {
  filtrarEmpresasOcultandoSemDelivery,
  idsDeliveryPendentes,
  mesclarFlagsDelivery,
} from '@/src/presentation/gestor-pedidos/kiosk/cacheEmpresasDeliveryKiosk'

const emp = (id: string): LoginEmpresaSnapshot => ({
  id,
  nomeFantasia: id,
  cnpj: '00',
  bloqueado: false,
})

describe('cacheEmpresasDeliveryKiosk', () => {
  it('esconde só o que já sabemos sem delivery; desconhecido continua visível', () => {
    const lista = [emp('a'), emp('b'), emp('c')]
    expect(
      filtrarEmpresasOcultandoSemDelivery(lista, { b: false, a: true }).map(e => e.id)
    ).toEqual(['a', 'c'])
  })

  it('pede só ids ainda sem flag', () => {
    expect(idsDeliveryPendentes([emp('a'), emp('b')], { a: true })).toEqual(['b'])
    expect(idsDeliveryPendentes([emp('a')], { a: false })).toEqual([])
  })

  it('grava true/false para cada id consultado', () => {
    expect(
      mesclarFlagsDelivery({ a: true }, ['b', 'c'], new Set(['c']))
    ).toEqual({ a: true, b: false, c: true })
  })
})
