import { NextResponse } from 'next/server'

/**
 * Relatório indisponível até a agregação existir no backend.
 * A montagem anterior (uma leitura por venda) sobrecarregava a API.
 * O use case permanece em `consultarRelatorioProdutosVendidosMvpUseCase`.
 */
export async function GET() {
  return NextResponse.json(
    { error: 'Relatório de produtos vendidos indisponível.' },
    { status: 404 }
  )
}
