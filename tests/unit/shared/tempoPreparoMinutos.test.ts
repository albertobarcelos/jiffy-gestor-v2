import { describe, expect, it } from 'vitest'
import {
  formatTempoPreparoMinutosInput,
  parseTempoPreparoMinutosInput,
  resolverTempoPreparoMinutosEfetivo,
  TEMPO_PREPARO_MINUTOS_MAX,
} from '@/src/shared/utils/tempoPreparoMinutos'

describe('tempoPreparoMinutos utils', () => {
  it('resolve menu ?? base', () => {
    expect(resolverTempoPreparoMinutosEfetivo(40, 25)).toBe(40)
    expect(resolverTempoPreparoMinutosEfetivo(null, 25)).toBe(25)
    expect(resolverTempoPreparoMinutosEfetivo(undefined, null)).toBeNull()
  })

  it('parseia input do formulário', () => {
    expect(parseTempoPreparoMinutosInput('')).toBeNull()
    expect(parseTempoPreparoMinutosInput('  ')).toBeNull()
    expect(parseTempoPreparoMinutosInput('30')).toBe(30)
    expect(parseTempoPreparoMinutosInput('0')).toBe(0)
    expect(parseTempoPreparoMinutosInput('abc')).toBe('invalid')
    expect(parseTempoPreparoMinutosInput('-1')).toBe('invalid')
    expect(parseTempoPreparoMinutosInput(String(TEMPO_PREPARO_MINUTOS_MAX + 1))).toBe(
      'invalid'
    )
  })

  it('formata valor para o input', () => {
    expect(formatTempoPreparoMinutosInput(null)).toBe('')
    expect(formatTempoPreparoMinutosInput(undefined)).toBe('')
    expect(formatTempoPreparoMinutosInput(45)).toBe('45')
  })
})
