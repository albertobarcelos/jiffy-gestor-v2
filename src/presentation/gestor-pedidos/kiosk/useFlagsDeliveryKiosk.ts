'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LoginEmpresaSnapshot } from '@/src/domain/types/LoginEmpresaSnapshot'
import { ensureHubBearerToken } from '@/src/presentation/utils/ensureHubBearerToken'
import { fetchIdsEmpresasComDelivery } from './empresasAcessoApi'
import {
  empresasVisiveisKiosk,
  gravarFlagsDeliveryKiosk,
  idsDeliveryPendentes,
  lerFlagsDeliveryKiosk,
  mesclarFlagsDelivery,
  type FlagsDeliveryKiosk,
} from './cacheEmpresasDeliveryKiosk'

/** A sonda no BFF pode passar de 3 min; no D2 o GIF não pode esperar isso. */
const TIMEOUT_SONDA_DELIVERY_MS = 6_000

/**
 * Lista do kiosk: cache na hora; se faltar flag, loading + uma sonda
 * (no máximo um punhado de lojas). Sem mostrar e depois esconder.
 */
export function useFlagsDeliveryKiosk(
  empresas: readonly LoginEmpresaSnapshot[],
  userId: string | null
) {
  const [flags, setFlags] = useState<FlagsDeliveryKiosk>(() => lerFlagsDeliveryKiosk(userId))
  const [falhou, setFalhou] = useState(false)
  const empresasRef = useRef(empresas)
  empresasRef.current = empresas
  const flagsRef = useRef(flags)
  flagsRef.current = flags
  const emCursoRef = useRef(false)

  useEffect(() => {
    setFlags(lerFlagsDeliveryKiosk(userId))
    setFalhou(false)
  }, [userId])

  const pendentes = useMemo(
    () => idsDeliveryPendentes(empresas, flags),
    [empresas, flags]
  )
  const pronto = empresas.length === 0 || pendentes.length === 0 || falhou
  const visiveis = useMemo(
    () => empresasVisiveisKiosk(empresas, flags, pronto, falhou),
    [empresas, flags, pronto, falhou]
  )

  const confirmarPendentes = useCallback(async () => {
    if (emCursoRef.current) return
    const missing = idsDeliveryPendentes(empresasRef.current, flagsRef.current)
    if (missing.length === 0) return
    emCursoRef.current = true
    try {
      const bearer = (await ensureHubBearerToken())?.token ?? null
      if (!bearer) {
        setFalhou(true)
        return
      }
      const comDelivery = await fetchIdsEmpresasComDelivery({ bearer, ids: missing })
      const next = mesclarFlagsDelivery(flagsRef.current, missing, comDelivery)
      flagsRef.current = next
      setFlags(next)
      gravarFlagsDeliveryKiosk(userId, next)
      setFalhou(false)
    } catch {
      setFalhou(true)
    } finally {
      emCursoRef.current = false
    }
  }, [userId])

  useEffect(() => {
    if (idsDeliveryPendentes(empresas, flags).length === 0) return
    void confirmarPendentes()
  }, [confirmarPendentes, empresas, flags])

  useEffect(() => {
    if (pronto) return
    const t = window.setTimeout(() => setFalhou(true), TIMEOUT_SONDA_DELIVERY_MS)
    return () => window.clearTimeout(t)
  }, [pronto])

  return { visiveis, pronto, confirmarPendentes }
}
