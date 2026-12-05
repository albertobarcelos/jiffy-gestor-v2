import { describe, expect, it } from 'vitest'
import { CategoriaPizza } from '@/src/domain/entities/pizza/CategoriaPizza'
import { PizzaCadastroInvalidoError } from '@/src/domain/pizza/PizzaCadastroInvalidoError'
import { validarRascunhoCategoriaPizza } from '@/src/domain/pizza/validarRascunhoCategoriaPizza'

describe('validarRascunhoCategoriaPizza', () => {
  it('rejeita categoria sem nome', () => {
    expect(() =>
      validarRascunhoCategoriaPizza({
        nome: '  ',
        tamanhos: [{ nome: 'GRANDE', ativo: true }],
        sabores: [],
      })
    ).toThrow(PizzaCadastroInvalidoError)
  })

  it('rejeita categoria sem tamanho ativo', () => {
    expect(() =>
      validarRascunhoCategoriaPizza({
        nome: 'PIZZAS',
        tamanhos: [{ nome: 'GRANDE', ativo: false }],
        sabores: [],
      })
    ).toThrow(/tamanho ativo/i)
  })

  it('rejeita sabor nomeado sem preco', () => {
    expect(() =>
      validarRascunhoCategoriaPizza({
        nome: 'PIZZAS',
        tamanhos: [{ nome: 'GRANDE', ativo: true }],
        sabores: [{ nome: 'CALABRESA', temPreco: false }],
      })
    ).toThrow(/CALABRESA/)
  })
})

describe('CategoriaPizza', () => {
  it('grava ativo, impressoras e ativoLocal, sem canal delivery inventado', () => {
    const categoria = CategoriaPizza.create({
      id: 'cat-1',
      nome: 'PIZZAS',
      ordem: 1,
      corHex: '#530CA3',
      iconName: 'pizza',
      regraPrecoMultiplosSabores: 'proporcional',
      ativoLocal: true,
      ativo: true,
      permiteDesconto: true,
      permiteAcrescimo: false,
      impressorasIds: ['imp-1'],
      imagemUrl: null,
      dataCriacao: '2026-01-01T00:00:00.000Z',
      dataAtualizacao: '2026-01-01T00:00:00.000Z',
    })

    const json = categoria.toJSON()
    expect(json.ativo).toBe(true)
    expect(json.ativoLocal).toBe(true)
    expect(json.impressorasIds).toEqual(['imp-1'])
    expect(json.permiteAcrescimo).toBe(false)
    expect(json).not.toHaveProperty('ativoDelivery')
  })

  it('rejeita rascunho sem tamanho ativo pelo agregado', () => {
    expect(() =>
      CategoriaPizza.validarRascunho({
        nome: 'PIZZAS',
        tamanhos: [{ nome: 'GRANDE', ativo: false }],
        sabores: [],
      })
    ).toThrow(/tamanho ativo/i)
  })
})
