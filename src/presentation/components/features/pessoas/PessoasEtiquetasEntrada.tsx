'use client'

import { useState } from 'react'
import { PainelEtiquetasPessoa } from '@/src/presentation/components/features/etiquetas-pessoa/PainelEtiquetasPessoa'

/** A tela de Pessoas abre o catálogo. Etiqueta não é item de menu. */
export function PessoasEtiquetasEntrada() {
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="mt-4 h-8 rounded-lg bg-primary px-[30px] text-sm font-semibold text-info hover:bg-primary/90"
      >
        Etiquetas
      </button>
      <PainelEtiquetasPessoa aberto={aberto} onFechar={() => setAberto(false)} />
    </>
  )
}
