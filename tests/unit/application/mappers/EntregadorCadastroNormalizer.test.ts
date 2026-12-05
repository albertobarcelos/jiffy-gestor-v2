import { describe, expect, it } from 'vitest'
import {
  normalizarEntregadorCadastroResumo,
  parsePaginaEntregadoresCadastro,
} from '@/src/application/mappers/EntregadorCadastroNormalizer'

describe('EntregadorCadastroNormalizer', () => {
  it('usa o filtro quando o summary não envia ativo', () => {
    const item = normalizarEntregadorCadastroResumo(
      { id: 'e1', nome: 'João', telefone: '65999999999' },
      false
    )
    expect(item).toEqual({
      id: 'e1',
      nome: 'João',
      telefone: '65999999999',
      ativo: false,
    })
  })

  it('prefere o ativo da API quando o detalhe envia o campo', () => {
    const item = normalizarEntregadorCadastroResumo(
      { id: 'e1', nome: 'João', telefone: null, ativo: false },
      true
    )
    expect(item?.ativo).toBe(false)
  })

  it('lê items, count e hasNext da página paginada', () => {
    const pagina = parsePaginaEntregadoresCadastro(
      {
        count: 2,
        limit: 100,
        hasNext: false,
        items: [{ id: 'e1', nome: 'Ana', telefone: '11' }],
      },
      true
    )
    expect(pagina.count).toBe(2)
    expect(pagina.hasNext).toBe(false)
    expect(pagina.items[0]?.ativo).toBe(true)
  })
})
