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
 * Aviso de canal WhatsApp ao entrar no Kanban delivery do Gestor.
 * Host só monta nesse quadro; a regra de “deve avisar” fica na application.
 */
export function useAvisoCanalWhatsAppKanban() {
  const empresaId = useTenantEmpresaId()
  const { data: canal, isLoading, isSuccess } = useCanalWhatsAppDelivery()

  const [painelConfigOpen, setPainelConfigOpen] = useState(false)
  const dispensadoNestaVisitaRef = useRef(false)

  const canalConectado = isSuccess && canal?.conectado === true
  const deveAvisar =
    Boolean(empresaId) &&
    !isLoading &&
    deveAvisarCanalWhatsAppKanban({
      quadroDelivery: true,
      snoozeAtivo: empresaId ? estaEmSnooze(empresaId) : false,
      consultaOk: isSuccess,
      canal: canal
        ? { conectado: canal.conectado, status: canal.status }
        : null,
    })

  useEffect(() => {
    return () => {
      showToast.dismiss(TOAST_AVISO_WHATSAPP_KANBAN_ID)
    }
  }, [])

  useEffect(() => {
    dispensadoNestaVisitaRef.current = false
    setPainelConfigOpen(false)
    showToast.dismiss(TOAST_AVISO_WHATSAPP_KANBAN_ID)
  }, [empresaId])

  const abrirPainelPeloToast = useCallback(() => {
    dispensadoNestaVisitaRef.current = true
    setPainelConfigOpen(true)
  }, [])

  useEffect(() => {
    if (!empresaId || dispensadoNestaVisitaRef.current) return
    if (canalConectado) {
      showToast.dismiss(TOAST_AVISO_WHATSAPP_KANBAN_ID)
      return
    }
    if (!deveAvisar) return

    exibirToastAvisoCanalWhatsAppKanban({
      empresaId,
      onConfigurar: abrirPainelPeloToast,
    })
    dispensadoNestaVisitaRef.current = true
  }, [empresaId, canalConectado, deveAvisar, abrirPainelPeloToast])

  useEffect(() => {
    if (!painelConfigOpen || !canalConectado) return
    setPainelConfigOpen(false)
  }, [painelConfigOpen, canalConectado])

  const fecharPainelConfig = useCallback(() => {
    setPainelConfigOpen(false)
  }, [])

  return {
    painelConfigOpen,
    fecharPainelConfig,
    canalConectado,
  }
}
