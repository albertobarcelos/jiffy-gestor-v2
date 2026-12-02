import { describe, expect, it } from 'vitest'
import {
  mesmaRotaLocal,
  pathHubComSinalGestor,
  pathLoginComSinalGestor,
  pathWhatsAppKiosk,
} from '@/src/presentation/gestor-pedidos/sessao/pathsGestorSessao'

describe('mesmaRotaLocal', () => {
  it('reconhece /login?gestor igual a si mesmo', () => {
    expect(
      mesmaRotaLocal(
        { pathname: '/login', search: '?gestor' },
        '/login?gestor'
      )
    ).toBe(true)
  })

  it('não trata /login e /login?gestor como a mesma rota', () => {
    expect(mesmaRotaLocal({ pathname: '/login', search: '' }, '/login?gestor')).toBe(
      false
    )
  })

  it('não trata /pedidos?gestor como login', () => {
    expect(
      mesmaRotaLocal({ pathname: '/pedidos', search: '?gestor' }, '/login?gestor')
    ).toBe(false)
  })
})

describe('pathHubComSinalGestor', () => {
  it('no ERP web continua Minhas Empresas', () => {
    expect(pathHubComSinalGestor({ hasTauri: false, search: '' })).toBe('/minhas-empresas')
  })

  it('no casco Windows vai à lista do Flow, não ao hub', () => {
    expect(pathHubComSinalGestor({ hasTauri: true, search: '' })).toBe('/pedidos/empresas?gestor')
    expect(pathHubComSinalGestor({ hasTauri: false, search: '?gestor' })).toBe(
      '/pedidos/empresas?gestor'
    )
  })
})

describe('pathLoginComSinalGestor', () => {
  it('no ERP web vai a /login', () => {
    expect(pathLoginComSinalGestor({ hasTauri: false, search: '', pathname: '/minhas-empresas' })).toBe(
      '/login'
    )
  })

  it('no Fredy e na lista do kiosk vai a /login?gestor', () => {
    expect(pathLoginComSinalGestor({ hasTauri: true, search: '' })).toBe('/login?gestor')
    expect(pathLoginComSinalGestor({ hasTauri: false, search: '?gestor' })).toBe('/login?gestor')
    expect(
      pathLoginComSinalGestor({
        hasTauri: false,
        search: '',
        pathname: '/pedidos/empresas',
      })
    ).toBe('/login?gestor')
  })
})

describe('pathWhatsAppKiosk', () => {
  it('sem janela fica no path do Flow', () => {
    expect(pathWhatsAppKiosk()).toBe('/pedidos/whatsapp?gestor')
  })
})
