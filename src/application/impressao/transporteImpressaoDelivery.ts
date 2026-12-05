export type TransporteImpressaoDelivery = 'agente-local' | 'fredy-android'

/** Windows/Chrome: Jiffy Print local. APK Kotlin: TCP nativo (IP e porta do vínculo). */
export function transporteImpressaoDelivery(cascoAndroid: boolean): TransporteImpressaoDelivery {
  return cascoAndroid ? 'fredy-android' : 'agente-local'
}
