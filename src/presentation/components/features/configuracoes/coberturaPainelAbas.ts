import {
  parsePrazoDraftCobertura,
  parseTaxaDraftCobertura,
} from '@/src/application/cobertura/parseDraftCobertura'

export {
  ativoCoberturaPendente,
  parsePrazoDraftCobertura,
  parseTaxaDraftCobertura,
} from '@/src/application/cobertura/parseDraftCobertura'

export const COBERTURA_PAINEL_ABAS = [
  { id: 'raios', label: 'Taxas por Raio' },
  { id: 'areas', label: 'Taxas por Área' },
  { id: 'manuais', label: 'Taxas Manuais' },
  { id: 'resumo', label: 'Resumo' },
] as const

export type CoberturaPainelAba = (typeof COBERTURA_PAINEL_ABAS)[number]['id']

export function camadasMapaCobertura(aba: CoberturaPainelAba): {
  raios: boolean
  areas: boolean
} {
  if (aba === 'raios') return { raios: true, areas: false }
  if (aba === 'areas') return { raios: false, areas: true }
  // Manuais e resumo: mantém as duas camadas visíveis no mapa.
  return { raios: true, areas: true }
}

export function linhaTaxaPrazoPendente(
  brutoTaxa: string,
  brutoPrazo: string,
  valorAtual: number,
  prazoAtual: number
): boolean {
  const taxa = parseTaxaDraftCobertura(brutoTaxa)
  const prazo = parsePrazoDraftCobertura(brutoPrazo)
  const taxaDiferente = brutoTaxa.trim() === '' || taxa === null || taxa !== valorAtual
  const prazoDiferente = brutoPrazo.trim() === '' || prazo === null || prazo !== prazoAtual
  return taxaDiferente || prazoDiferente
}

export type ResultadoLoteCobertura = {
  ok: number
  total: number
}

export function mensagemFalhaLoteCobertura(resultado: ResultadoLoteCobertura): string {
  return `Salvamos ${resultado.ok} de ${resultado.total}. Tente de novo nas que falharam.`
}
