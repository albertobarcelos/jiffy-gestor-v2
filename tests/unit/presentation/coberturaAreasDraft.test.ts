import { describe, expect, it } from 'vitest'
import {
  montarSalvarAreasCobertura,
  removerDraftCriacaoPorId,
} from '@/src/presentation/components/features/configuracoes/coberturaAreasDraft'
import type { AreaEntregaDTO } from '@/src/application/dto/delivery/CoberturaEntregaDTO'
import { pathsDeCirculo } from '@/src/shared/utils/geoJsonCircle'

const areaBase: AreaEntregaDTO = {
  id: 'a1',
  nome: 'Centro',
  area: {
    type: 'Polygon',
    coordinates: [
      [
        [-46.63, -23.55],
        [-46.62, -23.55],
        [-46.62, -23.56],
        [-46.63, -23.56],
        [-46.63, -23.55],
      ],
    ],
  },
  valorTaxa: 8,
  tempoEntregaInMinutes: 45,
  ativo: true,
  dataCriacao: '2026-01-01T00:00:00.000Z',
  dataAtualizacao: '2026-01-01T00:00:00.000Z',
}

describe('montarSalvarAreasCobertura', () => {
  it('monta criação a partir de rascunho de círculo', () => {
    const paths = pathsDeCirculo({ lat: -23.55, lng: -46.63 }, 400)
    const resultado = montarSalvarAreasCobertura({
      areas: [],
      taxasAreaDraft: {},
      prazosAreaDraft: {},
      ativosAreaDraft: {},
      geometriasAreaDraft: {},
      areasCriacaoDraft: [
        {
          id: 'r1',
          paths,
          forma: 'circulo',
          nome: 'Centro',
          valorTaxa: '12,50',
          tempoEntrega: '30',
          ativo: true,
        },
      ],
    })
    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return
    expect(resultado.patches).toHaveLength(0)
    expect(resultado.criacoes).toHaveLength(1)
    expect(resultado.criacoes[0].area.type).toBe('Polygon')
    expect(resultado.criacoes[0].nome).toBe('Centro')
    expect(resultado.criacoes[0].valorTaxa).toBe(12.5)
    expect(resultado.criacoes[0].tempoEntregaInMinutes).toBe(30)
    expect(resultado.criacoes[0].ativo).toBe(true)
  })

  it('exige nome e taxa no rascunho antes de criar', () => {
    const paths = pathsDeCirculo({ lat: -23.55, lng: -46.63 }, 400)
    const semNome = montarSalvarAreasCobertura({
      areas: [],
      taxasAreaDraft: {},
      prazosAreaDraft: {},
      ativosAreaDraft: {},
      geometriasAreaDraft: {},
      areasCriacaoDraft: [
        {
          id: 'r1',
          paths,
          forma: 'poligono',
          nome: '  ',
          valorTaxa: '8',
          tempoEntrega: '45',
          ativo: true,
        },
      ],
    })
    expect(semNome.ok).toBe(false)
    if (semNome.ok) return
    expect(semNome.erro).toMatch(/nome/i)

    const semTaxa = montarSalvarAreasCobertura({
      areas: [],
      taxasAreaDraft: {},
      prazosAreaDraft: {},
      ativosAreaDraft: {},
      geometriasAreaDraft: {},
      areasCriacaoDraft: [
        {
          id: 'r1',
          paths,
          forma: 'poligono',
          nome: 'Norte',
          valorTaxa: '',
          tempoEntrega: '45',
          ativo: true,
        },
      ],
    })
    expect(semTaxa.ok).toBe(false)
    if (semTaxa.ok) return
    expect(semTaxa.erro).toMatch(/taxa/i)
  })

  it('rejeita taxa inválida', () => {
    const resultado = montarSalvarAreasCobertura({
      areas: [areaBase],
      taxasAreaDraft: { a1: 'abc' },
      prazosAreaDraft: {},
      ativosAreaDraft: {},
      geometriasAreaDraft: {},
      areasCriacaoDraft: [],
    })
    expect(resultado.ok).toBe(false)
    if (resultado.ok) return
    expect(resultado.erro).toMatch(/Taxa inválida/)
  })
})

describe('removerDraftCriacaoPorId', () => {
  it('remove só o rascunho persistido', () => {
    const paths = pathsDeCirculo({ lat: -23.55, lng: -46.63 }, 400)
    const drafts = [
      {
        id: 'r1',
        paths,
        forma: 'circulo' as const,
        nome: '',
        valorTaxa: '',
        tempoEntrega: '45',
        ativo: true,
      },
      {
        id: 'r2',
        paths,
        forma: 'poligono' as const,
        nome: '',
        valorTaxa: '',
        tempoEntrega: '45',
        ativo: false,
      },
    ]
    expect(removerDraftCriacaoPorId(drafts, 'r1').map(d => d.id)).toEqual(['r2'])
  })
})
