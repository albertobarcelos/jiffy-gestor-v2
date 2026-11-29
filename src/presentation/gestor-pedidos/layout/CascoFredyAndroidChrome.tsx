'use client'

import { useEffect } from 'react'
import { useCascoFredyAndroid } from '@/src/presentation/gestor-pedidos/kiosk/useCascoFredyAndroid'
import { aplicarClasseCascoFredyNoDocumento } from './classeHtmlCascoFredyAndroid'

/**
 * Marca o documento quando o quadro corre no APK Kotlin —
 * safe-area, toque e overscroll ficam no CSS do casco.
 */
export function CascoFredyAndroidChrome() {
  const ativo = useCascoFredyAndroid()

  useEffect(() => {
    aplicarClasseCascoFredyNoDocumento(ativo)
    return () => aplicarClasseCascoFredyNoDocumento(false)
  }, [ativo])

  return null
}
