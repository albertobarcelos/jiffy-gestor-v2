import { NextRequest } from 'next/server'
import { normalizarSlugPublico } from '@/src/application/delivery-publico/normalizarSlugPublico'
import { proxyPublicDeliveryGet } from '@/src/infrastructure/bff/proxyPublicDeliveryRoute'

/**
 * GET /api/public/delivery/disponibilidade/[slug]
 * Proxy público → GET /api/v1/delivery/disponibilidade/:slug?tipoEntrega=&data=
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await params
  const slug = normalizarSlugPublico(rawSlug ?? '')
  if (!slug) {
    return Response.json({ error: 'Slug é obrigatório' }, { status: 400 })
  }

  const { searchParams } = new URL(request.url)
  const allowed = new URLSearchParams()
  const tipoEntrega = searchParams.get('tipoEntrega')
  const data = searchParams.get('data')
  if (tipoEntrega) allowed.set('tipoEntrega', tipoEntrega)
  if (data) allowed.set('data', data)

  return proxyPublicDeliveryGet(
    `/api/v1/delivery/disponibilidade/${encodeURIComponent(slug)}`,
    allowed,
    { incoming: request }
  )
}
