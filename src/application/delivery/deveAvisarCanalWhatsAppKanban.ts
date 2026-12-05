import type { CanalWhatsAppStatus } from '@/src/application/dto/delivery/CanalWhatsAppDeliveryDTO'

export type CanalWhatsAppAvisoResumo = {
  conectado: boolean
  status: CanalWhatsAppStatus
} | null

/**
 * Aviso no Kanban só no quadro delivery do Gestor.
 * Sem canal (404) ou desconectado: avisa. Conectando, falha de consulta e snooze: não.
 */
export function deveAvisarCanalWhatsAppKanban(input: {
  quadroDelivery: boolean
  snoozeAtivo: boolean
  consultaOk: boolean
  canal: CanalWhatsAppAvisoResumo
}): boolean {
  if (!input.quadroDelivery) return false
  if (input.snoozeAtivo) return false
  if (!input.consultaOk) return false
  if (input.canal?.conectado === true) return false
  if (input.canal?.status === 'conectando') return false
  return true
}
