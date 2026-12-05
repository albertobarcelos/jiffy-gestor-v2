import { describe, expect, it } from 'vitest'
import { MODO_IMPRESSAO_STONE_TEXTO } from '@/src/application/dto/terminais/PreferenciasFinalizacaoTerminalDTO'
import {
  montarCamposUpsertPreferenciasFinalizacao,
  parsePreferenciasFinalizacaoDeApi,
  terminalIdDePreferencia,
  valorModoStoneAoAlternar,
} from '@/src/application/mappers/PreferenciasFinalizacaoTerminalNormalizer'

describe('PreferenciasFinalizacaoTerminalNormalizer', () => {
  it('usa o enum vigente quando a API já envia modoImpressaoFinalizacao', () => {
    const prefs = parsePreferenciasFinalizacaoDeApi({
      modoImpressaoFinalizacao: 'naoImprimir',
      finalizaDireto: false,
      imprimeFinalizacao: true,
      finalizaUltimoTef: true,
      finalizaAutomatico: false,
      modoImpressaoFechamentoStone: 'texto',
    })
    expect(prefs).toEqual({
      modoImpressaoFinalizacao: 'naoImprimir',
      finalizaUltimoTef: true,
      modoImpressaoFechamentoStone: 'texto',
    })
  })

  it('recompõe o modo a partir dos campos deprecados', () => {
    expect(
      parsePreferenciasFinalizacaoDeApi({
        finalizaDireto: false,
        imprimeFinalizacao: true,
      }).modoImpressaoFinalizacao
    ).toBe('perguntar')
    expect(
      parsePreferenciasFinalizacaoDeApi({
        finalizaDireto: true,
        imprimeFinalizacao: true,
      }).modoImpressaoFinalizacao
    ).toBe('imprimir')
    expect(
      parsePreferenciasFinalizacaoDeApi({
        finalizaDireto: true,
        imprimeFinalizacao: false,
      }).modoImpressaoFinalizacao
    ).toBe('naoImprimir')
  })

  it('cai em finalizaAutomatico quando finalizaUltimoTef não vem', () => {
    expect(parsePreferenciasFinalizacaoDeApi({ finalizaAutomatico: true }).finalizaUltimoTef).toBe(
      true
    )
    expect(parsePreferenciasFinalizacaoDeApi({}).finalizaUltimoTef).toBe(false)
  })

  it('trata Stone vazio ou não-string como null', () => {
    expect(parsePreferenciasFinalizacaoDeApi({ modoImpressaoFechamentoStone: '  ' }).modoImpressaoFechamentoStone).toBeNull()
    expect(parsePreferenciasFinalizacaoDeApi({ modoImpressaoFechamentoStone: 1 }).modoImpressaoFechamentoStone).toBeNull()
  })

  it('ao ligar Stone reusa o valor salvo ou envia texto', () => {
    expect(valorModoStoneAoAlternar(false, 'texto')).toBeNull()
    expect(valorModoStoneAoAlternar(true, null)).toBe(MODO_IMPRESSAO_STONE_TEXTO)
    expect(valorModoStoneAoAlternar(true, 'custom')).toBe('custom')
  })

  it('monta o PUT só com os campos vigentes', () => {
    expect(
      montarCamposUpsertPreferenciasFinalizacao({
        modoImpressaoFinalizacao: 'imprimir',
        finalizaUltimoTef: true,
        modoImpressaoFechamentoStone: 'texto',
      })
    ).toEqual({
      modoImpressaoFinalizacao: 'imprimir',
      finalizaUltimoTef: true,
      modoImpressaoFechamentoStone: 'texto',
    })
  })

  it('lê terminalId da preferência ou do objeto aninhado', () => {
    expect(terminalIdDePreferencia({ terminalId: 't1' })).toBe('t1')
    expect(terminalIdDePreferencia({ terminal: { id: 't2' } })).toBe('t2')
    expect(terminalIdDePreferencia({})).toBeNull()
  })
})
