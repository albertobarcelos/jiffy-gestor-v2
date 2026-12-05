import { describe, expect, it } from 'vitest'
import {
  mapMesaAbertaSummary,
  numeroMesaDeApi,
} from '@/src/application/mappers/MesasAbertasMapper'

describe('MesasAbertasMapper', () => {
  it('mantém numeroMesa como string do contrato', () => {
    expect(numeroMesaDeApi('12')).toBe('12')
    expect(numeroMesaDeApi(7)).toBe('7')
    expect(numeroMesaDeApi('  ')).toBeUndefined()
    expect(numeroMesaDeApi(null)).toBeUndefined()
  })

  it('lê os campos extras da listagem de produção', () => {
    const mesa = mapMesaAbertaSummary({
      id: 'm1',
      numeroVenda: 10,
      codigoVenda: 'ABC',
      numeroMesa: '8',
      valorFinal: 50,
      tipoVenda: 'mesa',
      abertoPorId: 'u1',
      codigoTerminal: '01',
      terminalId: 't1',
      dataCriacao: '2026-01-01T10:00:00',
      clienteNome: 'Maria',
      identificacao: 'Mesa 8',
      vendaCompartilhada: true,
      rodizioAberto: true,
      totalValorProdutosRemovidos: 12.5,
    })
    expect(mesa).toMatchObject({
      id: 'm1',
      numeroMesa: '8',
      clienteNome: 'Maria',
      vendaCompartilhada: true,
      rodizioAberto: true,
      totalValorProdutosRemovidos: 12.5,
    })
  })
})
