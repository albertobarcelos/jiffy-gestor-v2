'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LoginEmpresaSnapshot } from '@/src/domain/types/LoginEmpresaSnapshot'
import { ensureHubBearerToken } from '@/src/presentation/utils/ensureHubBearerToken'
import { fetchIdsEmpresasComDelivery } from './empresasAcessoApi'
import {
  filtrarEmpresasOcultandoSemDelivery,
  gravarFlagsDeliveryKiosk,
  idsDeliveryPendentes,
  lerFlagsDeliveryKiosk,
  mesclarFlagsDelivery,
  type FlagsDeliveryKiosk,
} from './cacheEmpresasDeliveryKiosk'

const ATRASO_IDLE_MS = 2500

/**
 * Filtro leve: cache local na hora, rede só para ids ainda desconhecidos
 * (depois do quadro assentar, ou quando o utilizador abre a troca).
 */
export function useFlagsDeliveryKiosk(
  empresas: readonly LoginEmpresaSnapshot[],
  userId: string | null
) {
  const [flags, setFlags] = useState<FlagsDeliveryKiosk>(() => lerFlagsDeliveryKiosk(userId))
  const empresasRef = useRef(empresas)
  empresasRef.current = empresas
  const flagsRef = useRef(flags)
  flagsRef.current = flags
  const emCursoRef = useRef(false)

  useEffect(() => {
    setFlags(lerFlagsDeliveryKiosk(userId))
  }, [userId])

  const visiveis = useMemo(
    () => filtrarEmpresasOcultandoSemDelivery(empresas, flags),
    [empresas, flags]
  )

  const confirmarPendentes = useCallback(async () => {
    if (emCursoRef.current) return
    const missing = idsDeliveryPendentes(empresasRef.current, flagsRef.current)
    if (missing.length === 0) return
    emCursoRef.current = true
    try {
      const bearer = (await ensureHubBearerToken())?.token ?? null
      if (!bearer) return
      const comDelivery = await fetchIdsEmpresasComDelivery({ bearer, ids: missing })
      const next = mesclarFlagsDelivery(flagsRef.current, missing, comDelivery)
      flagsRef.current = next
      setFlags(next)
      gravarFlagsDeliveryKiosk(userId, next)
    } catch {
      /* mantém o que já está visível */
    } finally {
      emCursoRef.current = false
    }
  }, [userId])

  useEffect(() => {
    if (idsDeliveryPendentes(empresas, flags).length === 0) return
    const t = window.setTimeout(() => {
      void confirmarPendentes()
    }, ATRASO_IDLE_MS)
    return () => window.clearTimeout(t)
  }, [confirmarPendentes, empresas, flags])

  return { visiveis, confirmarPendentes }
}
