import { PessoasEtiquetasEntrada } from '@/src/presentation/components/features/pessoas/PessoasEtiquetasEntrada'

export default function PessoasPage() {
  return (
    <div className="h-full">
      <div className="px-1 py-4 md:px-[30px]">
        <p className="text-sm font-semibold text-primary md:text-lg">Pessoas</p>
        <p className="mt-1 text-sm text-secondary-text">Catálogo de etiquetas da empresa.</p>
        <PessoasEtiquetasEntrada />
      </div>
    </div>
  )
}
