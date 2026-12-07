/**
 * Endereço do catálogo substitui o salvo no navegador.
 * Blob local é preview de upload ainda em andamento e não deve ser trocado.
 */
export function midiaCabecalhoComCatalogo(
  atual: string | null,
  daApi: string | null
): string | null {
  if (atual?.startsWith('blob:')) return atual
  return daApi
}
