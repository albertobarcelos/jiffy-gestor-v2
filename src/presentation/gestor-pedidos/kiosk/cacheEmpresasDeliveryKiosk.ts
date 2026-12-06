import type { LoginEmpresaSnapshot } from '@/src/domain/types/LoginEmpresaSnapshot'

export const STORAGE_FLAGS_DELIVERY_KIOSK = 'jiffy.kiosk.flags-delivery'

/** `true` = tem delivery; `false` = já sabemos que não tem. Ausente = ainda não consultado. */
export type FlagsDeliveryKiosk = Record<string, boolean>

function storageLocal(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function chaveFlags(userId: string | null): string {
  return userId?.trim() ? `${STORAGE_FLAGS_DELIVERY_KIOSK}.${userId.trim()}` : STORAGE_FLAGS_DELIVERY_KIOSK
}

export function lerFlagsDeliveryKiosk(userId: string | null): FlagsDeliveryKiosk {
  const storage = storageLocal()
  if (!storage) return {}
  try {
    const raw = storage.getItem(chaveFlags(userId))
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const flags: FlagsDeliveryKiosk = {}
    for (const [id, valor] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof valor === 'boolean' && id.trim()) flags[id] = valor
    }
    return flags
  } catch {
    return {}
  }
}

export function gravarFlagsDeliveryKiosk(userId: string | null, flags: FlagsDeliveryKiosk): void {
  const storage = storageLocal()
  if (!storage) return
  try {
    storage.setItem(chaveFlags(userId), JSON.stringify(flags))
  } catch {
    /* quota / modo privado */
  }
}

/** Só lojas já confirmadas com delivery. Desconhecido não entra na lista. */
export function filtrarEmpresasComDeliveryConfirmado(
  empresas: readonly LoginEmpresaSnapshot[],
  flags: FlagsDeliveryKiosk
): LoginEmpresaSnapshot[] {
  return empresas.filter(empresa => flags[empresa.id] === true)
}

/**
 * Sonda de delivery pode levar minutos (várias lojas × 30s).
 * Se falhar ou estourar o tempo, mostra a lista do hub em vez de travar no GIF.
 */
export function empresasVisiveisKiosk(
  empresas: readonly LoginEmpresaSnapshot[],
  flags: FlagsDeliveryKiosk,
  pronto: boolean,
  falhou: boolean
): LoginEmpresaSnapshot[] {
  if (!pronto) return []
  if (falhou) return empresas.filter(empresa => Boolean(empresa.id) && !empresa.bloqueado)
  return filtrarEmpresasComDeliveryConfirmado(empresas, flags)
}

/**
 * Drop da toolbar: cache local, sem sonda. A loja atual continua visível
 * mesmo se a flag ainda não estiver gravada.
 */
export function opcoesEmpresaKioskDoCache(
  empresas: readonly LoginEmpresaSnapshot[],
  flags: FlagsDeliveryKiosk,
  empresaAtualId: string | null
): LoginEmpresaSnapshot[] {
  return empresas.filter(empresa => {
    if (!empresa.id || empresa.bloqueado) return false
    if (empresaAtualId && empresa.id === empresaAtualId) return true
    return flags[empresa.id] === true
  })
}

export function idsDeliveryPendentes(
  empresas: readonly LoginEmpresaSnapshot[],
  flags: FlagsDeliveryKiosk
): string[] {
  return empresas.map(empresa => empresa.id).filter(id => flags[id] === undefined)
}

export function mesclarFlagsDelivery(
  atuais: FlagsDeliveryKiosk,
  consultados: readonly string[],
  comDelivery: ReadonlySet<string>
): FlagsDeliveryKiosk {
  const next: FlagsDeliveryKiosk = { ...atuais }
  for (const id of consultados) {
    next[id] = comDelivery.has(id)
  }
  return next
}
