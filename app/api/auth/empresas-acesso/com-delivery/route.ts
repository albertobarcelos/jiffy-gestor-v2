import { NextRequest, NextResponse } from 'next/server'
import { ApiError } from '@/src/infrastructure/api/apiClient'
import { validateRequest } from '@/src/shared/utils/validateRequest'
import { isLikelyHubSessionTokenError } from '@/src/presentation/components/features/minhas-empresas/utils/hubSessionTokenFeedback'
import {
  criarClienteProbeEmpresa,
  filtrarEmpresasComDeliveryConfigurado,
} from '@/src/infrastructure/api/probeEmpresaDeliveryConfigurada'

const MAX_IDS = 40

/**
 * POST /api/auth/empresas-acesso/com-delivery
 * Recebe ids do hub/login e devolve só os que têm empresa delivery.
 * Não grava cookie de tenant.
 */
export async function POST(request: NextRequest) {
  try {
    const validation = validateRequest(request, { requireEmpresaId: false })
    if (!validation.valid || !validation.tokenInfo) {
      return validation.error!
    }

    const body = (await request.json().catch(() => null)) as { ids?: unknown } | null
    const rawIds = Array.isArray(body?.ids) ? body.ids : []
    const ids = [
      ...new Set(
        rawIds
          .filter((id): id is string => typeof id === 'string')
          .map(id => id.trim())
          .filter(Boolean)
      ),
    ].slice(0, MAX_IDS)

    if (ids.length === 0) {
      return NextResponse.json({ ids: [] as string[] })
    }

    const comDelivery = await filtrarEmpresasComDeliveryConfigurado(
      criarClienteProbeEmpresa(),
      validation.tokenInfo.token,
      ids.map(id => ({ id }))
    )
    return NextResponse.json({ ids: comDelivery.map(e => e.id) })
  } catch (error) {
    if (error instanceof ApiError) {
      const message = error.message || 'Não foi possível filtrar as empresas'
      if (error.status === 401 && !isLikelyHubSessionTokenError(message)) {
        return NextResponse.json({ message }, { status: 403 })
      }
      return NextResponse.json({ message }, { status: error.status })
    }
    console.error('[empresas-acesso/com-delivery]', error)
    return NextResponse.json({ message: 'Não foi possível filtrar as empresas' }, { status: 500 })
  }
}
