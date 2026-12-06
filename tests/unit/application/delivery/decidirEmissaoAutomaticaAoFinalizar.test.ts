import { describe, expect, it } from 'vitest'
import {
  decidirEmissaoAutomaticaAoFinalizar,
  deveEmitirNotaAutomaticaNesteCliente,
  resolverStatusParaEmissaoAutomatica,
  vendaElegivelParaEmissaoAutomaticaAoFinalizar,
} from '@/src/application/delivery/decidirEmissaoAutomaticaAoFinalizar'

const estacoes = [
  { id: 'balcao', gestorDelivery: false, emissaoAutomaticaAoFinalizar: false },
  {
    id: 'principal',
    gestorDelivery: true,
    emissaoAutomaticaAoFinalizar: true,
  },
]

describe('deveEmitirNotaAutomaticaNesteCliente', () => {
  it('emite no Gestor e ignora o app do entregador', () => {
    expect(deveEmitirNotaAutomaticaNesteCliente(false)).toBe(true)
    expect(deveEmitirNotaAutomaticaNesteCliente(true)).toBe(false)
  })
})

describe('decidirEmissaoAutomaticaAoFinalizar', () => {
  it('emite no PC da Principal quando a flag dela está ligada e o status é FINALIZADO', () => {
    expect(
      decidirEmissaoAutomaticaAoFinalizar({
        estacaoVinculadaId: 'principal',
        estacoes,
        statusDelivery: 'FINALIZADO',
        superficieApp: false,
      })
    ).toEqual({ emitir: true, receptoraId: 'principal' })
  })

  it('não emite se a flag da Principal estiver desligada', () => {
    expect(
      decidirEmissaoAutomaticaAoFinalizar({
        estacaoVinculadaId: 'principal',
        estacoes: estacoes.map(e =>
          e.id === 'principal' ? { ...e, emissaoAutomaticaAoFinalizar: false } : e
        ),
        statusDelivery: 'FINALIZADO',
        superficieApp: false,
      })
    ).toEqual({ emitir: false, receptoraId: 'principal' })
  })

  it('ignora a flag de outra estação — só a Principal manda', () => {
    expect(
      decidirEmissaoAutomaticaAoFinalizar({
        estacaoVinculadaId: 'principal',
        estacoes: [
          { id: 'balcao', gestorDelivery: false, emissaoAutomaticaAoFinalizar: true },
          { id: 'principal', gestorDelivery: true, emissaoAutomaticaAoFinalizar: false },
        ],
        statusDelivery: 'FINALIZADO',
        superficieApp: false,
      })
    ).toEqual({ emitir: false, receptoraId: 'principal' })
  })

  it('não emite no PC que não é a Principal, mesmo com a flag dela ligada', () => {
    expect(
      decidirEmissaoAutomaticaAoFinalizar({
        estacaoVinculadaId: 'balcao',
        estacoes,
        statusDelivery: 'FINALIZADO',
        superficieApp: false,
      })
    ).toEqual({ emitir: false, receptoraId: 'principal' })
  })

  it('não emite antes do FINALIZADO', () => {
    expect(
      decidirEmissaoAutomaticaAoFinalizar({
        estacaoVinculadaId: 'principal',
        estacoes,
        statusDelivery: 'PRONTO',
        superficieApp: false,
      }).emitir
    ).toBe(false)
  })

  it('emite com alias ENTREGUE — quem moveu o card não entra na decisão', () => {
    expect(
      decidirEmissaoAutomaticaAoFinalizar({
        estacaoVinculadaId: 'principal',
        estacoes,
        statusDelivery: 'ENTREGUE',
        superficieApp: false,
      }).emitir
    ).toBe(true)
  })

  it('não emite no app do entregador', () => {
    expect(
      decidirEmissaoAutomaticaAoFinalizar({
        estacaoVinculadaId: 'principal',
        estacoes,
        statusDelivery: 'FINALIZADO',
        superficieApp: true,
      }).emitir
    ).toBe(false)
  })
})

describe('resolverStatusParaEmissaoAutomatica', () => {
  it('trata coluna Entregues como FINALIZADO', () => {
    expect(
      resolverStatusParaEmissaoAutomatica({
        statusDelivery: null,
        etapaKanban: 'FINALIZADAS',
      })
    ).toBe('FINALIZADO')
  })
})

describe('vendaElegivelParaEmissaoAutomaticaAoFinalizar', () => {
  const base = {
    tabelaOrigem: 'venda_gestor' as const,
    tipoVenda: 'delivery',
    statusEtapaOperacional: 'FINALIZADO',
  }

  it('aceita finalizado sem status fiscal', () => {
    expect(vendaElegivelParaEmissaoAutomaticaAoFinalizar(base)).toBe(true)
  })

  it('recusa nota já emitida', () => {
    expect(
      vendaElegivelParaEmissaoAutomaticaAoFinalizar({ ...base, statusFiscal: 'EMITIDA' })
    ).toBe(false)
  })

  it('recusa pedido ainda em rota', () => {
    expect(
      vendaElegivelParaEmissaoAutomaticaAoFinalizar({
        ...base,
        statusEtapaOperacional: 'EM_ROTA',
      })
    ).toBe(false)
  })

  it('aceita status fiscal UNKNOWN (ainda sem nota)', () => {
    expect(
      vendaElegivelParaEmissaoAutomaticaAoFinalizar({ ...base, statusFiscal: 'UNKNOWN' })
    ).toBe(true)
  })
})
