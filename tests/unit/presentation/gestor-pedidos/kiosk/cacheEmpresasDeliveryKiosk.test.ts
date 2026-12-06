import { describe, expect, it } from 'vitest'
import type { LoginEmpresaSnapshot } from '@/src/domain/types/LoginEmpresaSnapshot'
import {
  empresasVisiveisKiosk,
  filtrarEmpresasComDeliveryConfirmado,
  idsDeliveryPendentes,
  mesclarFlagsDelivery,
  opcoesEmpresaKioskDoCache,
} from '@/src/presentation/gestor-pedidos/kiosk/cacheEmpresasDeliveryKiosk'

const emp = (id: string, bloqueado = false): LoginEmpresaSnapshot => ({
  id,
  nomeFantasia: id,
  cnpj: '00',
  bloqueado,
})

describe('cacheEmpresasDeliveryKiosk', () => {
  it('só lista lojas já confirmadas com delivery', () => {
    const lista = [emp('a'), emp('b'), emp('c')]
    expect(
      filtrarEmpresasComDeliveryConfirmado(lista, { b: false, a: true }).map(e => e.id)
    ).toEqual(['a'])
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

  it('se a sonda falhar, mostra as lojas do hub em vez de lista vazia', () => {
    const lista = [emp('a'), emp('bloq', true)]
    expect(empresasVisiveisKiosk(lista, {}, false, false)).toEqual([])
    expect(empresasVisiveisKiosk(lista, { a: true }, true, false).map(e => e.id)).toEqual(['a'])
    expect(empresasVisiveisKiosk(lista, {}, true, true).map(e => e.id)).toEqual(['a'])
  })

  it('no drop usa o cache e mantém a loja atual mesmo sem flag', () => {
    const lista = [emp('atual'), emp('com'), emp('sem'), emp('bloq', true)]
    expect(
      opcoesEmpresaKioskDoCache(lista, { com: true, sem: false }, 'atual').map(e => e.id)
    ).toEqual(['atual', 'com'])
  })
})
