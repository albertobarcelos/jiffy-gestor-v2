'use client'

import { useEffect, useState } from 'react'
import { estaNoFredyAndroid } from './cascoFredyAndroid'

/**
 * APK Kotlin. Hidrata em `false` (SSR) e confirma no efeito —
 * não misturar com layout compacto (inbox).
 */
export function useCascoFredyAndroid(): boolean {
  const [casco, setCasco] = useState(false)

  useEffect(() => {
    setCasco(estaNoFredyAndroid())
  }, [])

  return casco
}
