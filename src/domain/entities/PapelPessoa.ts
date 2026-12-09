export const PAPEIS_PESSOA = ['CLIENTE', 'FORNECEDOR'] as const

export type PapelPessoa = (typeof PAPEIS_PESSOA)[number]

export function ehPapelPessoa(valor: string): valor is PapelPessoa {
  return valor === 'CLIENTE' || valor === 'FORNECEDOR'
}
