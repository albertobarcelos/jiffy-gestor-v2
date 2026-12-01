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

export function filtrarEmpresasOcultandoSemDelivery(
  empresas: readonly LoginEmpresaSnapshot[],
  flags: FlagsDeliveryKiosk
): LoginEmpresaSnapshot[] {
  return empresas.filter(empresa => flags[empresa.id] !== false)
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
