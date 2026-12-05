'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { deveAvisarCanalWhatsAppKanban } from '@/src/application/delivery/deveAvisarCanalWhatsAppKanban'
import { useCanalWhatsAppDelivery } from '@/src/presentation/hooks/useCanalWhatsAppDelivery'
import { useTenantEmpresaId } from '@/src/presentation/hooks/useTenantQueryKey'
import { estaEmSnooze } from '@/src/presentation/components/features/kanban/rules/whatsappKanbanAviso.storage'
import {
  exibirToastAvisoCanalWhatsAppKanban,
  TOAST_AVISO_WHATSAPP_KANBAN_ID,
} from '@/src/presentation/components/features/kanban/components/AvisoCanalWhatsAppKanbanToast'
import { showToast } from '@/src/shared/utils/toast'

/**
 * Um GET do canal já cacheado. Sem aviso em snooze, erro ou QR conectando.
 * Painel de config só sobe no Configurar.
 */
export function useAvisoCanalWhatsAppKanban() {
  const empresaId = useTenantEmpresaId()
  const snoozeAtivo = Boolean(empresaId) && estaEmSnooze(empresaId ?? '')
  const { data: canal, isSuccess } = useCanalWhatsAppDelivery({
    enabled: Boolean(empresaId) && !snoozeAtivo,
  })

  const [painelConfigOpen, setPainelConfigOpen] = useState(false)
  const dispensadoNestaVisitaRef = useRef(false)
  const canalConectado = isSuccess && canal?.conectado === true
  const deveAvisar = deveAvisarCanalWhatsAppKanban({
    quadroDelivery: true,
    snoozeAtivo,
    consultaOk: isSuccess,
    canal: canal ? { conectado: canal.conectado, status: canal.status } : null,
  })

  useEffect(() => {
    dispensadoNestaVisitaRef.current = false
    setPainelConfigOpen(false)
    showToast.dismiss(TOAST_AVISO_WHATSAPP_KANBAN_ID)
    return () => {
      showToast.dismiss(TOAST_AVISO_WHATSAPP_KANBAN_ID)
    }
  }, [empresaId])

  const abrirPainelPeloToast = useCallback(() => {
    dispensadoNestaVisitaRef.current = true
    setPainelConfigOpen(true)
  }, [])

  useEffect(() => {
    if (canalConectado) {
      showToast.dismiss(TOAST_AVISO_WHATSAPP_KANBAN_ID)
      setPainelConfigOpen(false)
      return
    }
    if (!empresaId || dispensadoNestaVisitaRef.current || !deveAvisar) return
    exibirToastAvisoCanalWhatsAppKanban({
      empresaId,
      onConfigurar: abrirPainelPeloToast,
    })
    dispensadoNestaVisitaRef.current = true
  }, [empresaId, canalConectado, deveAvisar, abrirPainelPeloToast])

  const fecharPainelConfig = useCallback(() => setPainelConfigOpen(false), [])

  return {
    painelConfigOpen,
    fecharPainelConfig,
  }
}
