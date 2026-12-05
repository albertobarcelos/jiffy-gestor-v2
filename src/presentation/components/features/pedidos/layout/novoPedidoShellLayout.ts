/** Padding horizontal compartilhado entre header e conteúdo do modal Novo Pedido. */
export const NOVO_PEDIDO_SHELL_PADDING_X_CLASS = 'px-3 sm:px-6'

/**
 * Abaixo disto o passo de produtos vira catálogo + carrinho em painel.
 * O grid de 3 colunas (grupos | grade | carrinho) precisa de ~1024px.
 */
export const LARGURA_NOVO_PEDIDO_COMPACTO_PX = 1024

export function novoPedidoDeveSerCompacto(larguraViewportPx: number): boolean {
  return larguraViewportPx < LARGURA_NOVO_PEDIDO_COMPACTO_PX
}
