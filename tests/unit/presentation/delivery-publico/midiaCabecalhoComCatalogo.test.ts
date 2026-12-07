import { describe, expect, it } from 'vitest'
import { midiaCabecalhoComCatalogo } from '@/src/presentation/components/features/delivery-publico/shared/utils/midiaCabecalhoComCatalogo'

const urlSalva = 'https://cdn.exemplo/logo-antiga.webp'
const urlCatalogo = 'https://cdn.exemplo/logo-atual.webp'

describe('midiaCabecalhoComCatalogo', () => {
  it('mantém o preview local enquanto o upload não terminou', () => {
    expect(midiaCabecalhoComCatalogo('blob:http://localhost/preview', urlCatalogo)).toBe(
      'blob:http://localhost/preview'
    )
  })

  it('troca o endereço salvo pelo que o catálogo devolveu', () => {
    expect(midiaCabecalhoComCatalogo(urlSalva, urlCatalogo)).toBe(urlCatalogo)
  })

  it('limpa o endereço salvo quando o catálogo não tem imagem', () => {
    expect(midiaCabecalhoComCatalogo(urlSalva, null)).toBeNull()
  })
})
