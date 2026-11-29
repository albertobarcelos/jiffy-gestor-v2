export type TransporteImpressaoDelivery = 'agente-local' | 'fredy-android'

/** Windows/Chrome: Jiffy Print local. APK Kotlin: TCP 9100 nativo. */
export function transporteImpressaoDelivery(cascoAndroid: boolean): TransporteImpressaoDelivery {
  return cascoAndroid ? 'fredy-android' : 'agente-local'
}
