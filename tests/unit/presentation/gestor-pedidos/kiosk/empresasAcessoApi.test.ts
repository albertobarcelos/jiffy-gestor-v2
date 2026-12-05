import { describe, expect, it } from 'vitest'
import {
  deveIrAoLoginPorSessao,
  filtrarEmpresasPorIdsComDelivery,
  mapEmpresaAcessoItem,
  parsePaginaEmpresasAcesso,
} from '@/src/presentation/gestor-pedidos/kiosk/empresasAcessoApi'

describe('empresasAcessoApi', () => {
  it('mapeia item da lista paginada e ignora inativa', () => {
    expect(
      mapEmpresaAcessoItem({
        id: 'a',
        nomeFantasia: 'Espetinho',
        cnpj: '30306231000199',
        bloqueado: false,
      })
    ).toEqual({
      id: 'a',
      nomeFantasia: 'Espetinho',
      cnpj: '30306231000199',
      bloqueado: false,
    })
    expect(mapEmpresaAcessoItem({ id: 'b', nomeFantasia: 'X', cnpj: '1', ativo: false })).toBeNull()
  })

  it('lê items, count e hasNext do backend', () => {
    const pagina = parsePaginaEmpresasAcesso({
      items: [{ id: 'a', nomeFantasia: 'A', cnpj: '00', bloqueado: false }],
      count: 25,
      hasNext: true,
    })
    expect(pagina.items).toHaveLength(1)
    expect(pagina.count).toBe(25)
    expect(pagina.hasNext).toBe(true)
    expect(pagina.nextOffset).toBe(1)
  })

  it('preserva nextOffset do BFF após filtro de delivery', () => {
    const pagina = parsePaginaEmpresasAcesso({
      items: [{ id: 'a', nomeFantasia: 'A', cnpj: '00', bloqueado: false }],
      count: 25,
      hasNext: true,
      nextOffset: 10,
    })
    expect(pagina.nextOffset).toBe(10)
  })

  it('mantém só empresas cujo id tem delivery', () => {
    const lista = [
      { id: 'com', nomeFantasia: 'A', cnpj: '1', bloqueado: false },
      { id: 'sem', nomeFantasia: 'B', cnpj: '2', bloqueado: false },
    ]
    expect(filtrarEmpresasPorIdsComDelivery(lista, new Set(['com'])).map(e => e.id)).toEqual(['com'])
  })

  it('token 401 ou mensagem de expirado manda ao login', () => {
    expect(deveIrAoLoginPorSessao(401, 'qualquer')).toBe(true)
    expect(deveIrAoLoginPorSessao(403, 'Token inválido ou expirado')).toBe(true)
    expect(deveIrAoLoginPorSessao(403, 'Empresa bloqueada')).toBe(false)
  })
})
