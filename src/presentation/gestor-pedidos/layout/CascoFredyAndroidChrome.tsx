'use client'

import { useEffect } from 'react'
import { obterPonteFredyAndroid } from '@/src/infrastructure/printing/android/fredyAndroidPrintBridge'
import { useCascoFredyAndroid } from '@/src/presentation/gestor-pedidos/kiosk/useCascoFredyAndroid'
import { instalarToqueHapticoFredyAndroid } from '@/src/presentation/gestor-pedidos/kiosk/toqueHapticoFredyAndroid'
import { aplicarClasseCascoFredyNoDocumento } from './classeHtmlCascoFredyAndroid'

/**
 * Marca o documento quando o quadro corre no APK Kotlin —
 * safe-area, toque e overscroll ficam no CSS do casco.
 */
export function CascoFredyAndroidChrome() {
  const ativo = useCascoFredyAndroid()

  useEffect(() => {
    aplicarClasseCascoFredyNoDocumento(ativo)
    if (!ativo) return () => aplicarClasseCascoFredyNoDocumento(false)
    const limparHaptico = instalarToqueHapticoFredyAndroid(obterPonteFredyAndroid())
    return () => {
      limparHaptico()
      aplicarClasseCascoFredyNoDocumento(false)
    }
  }, [ativo])

  return null
}
