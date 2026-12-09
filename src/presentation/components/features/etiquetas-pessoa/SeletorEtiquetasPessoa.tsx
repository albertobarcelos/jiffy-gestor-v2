'use client'

import { useEtiquetasPessoa } from '@/src/presentation/hooks/useEtiquetasPessoa'

export function idsEtiquetasDaResposta(valor: unknown): string[] {
  if (!Array.isArray(valor)) return []
  const ids = valor.flatMap(item => {
    if (!item || typeof item !== 'object') return []
    const id = (item as { id?: unknown }).id
    return typeof id === 'string' && id.trim() ? [id.trim()] : []
  })
  return [...new Set(ids)]
}

interface SeletorEtiquetasPessoaProps {
  selecionadas: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
}

export function SeletorEtiquetasPessoa({
  selecionadas,
  onChange,
  disabled = false,
}: SeletorEtiquetasPessoaProps) {
  const { etiquetas, carregando, erro } = useEtiquetasPessoa(true)

  function alternar(id: string) {
    if (selecionadas.includes(id)) {
      onChange(selecionadas.filter(item => item !== id))
      return
    }
    onChange([...selecionadas, id])
  }

  return (
    <fieldset className="bg-info px-1 py-3 md:px-5" disabled={disabled}>
      <legend className="text-sm font-semibold text-primary-text">Etiquetas</legend>
      {carregando && etiquetas.length === 0 ? (
        <p className="mt-2 text-xs text-secondary-text">Carregando etiquetas...</p>
      ) : null}
      {erro ? <p className="mt-2 text-xs text-secondary-text">{erro}</p> : null}
      {!carregando && !erro && etiquetas.length === 0 ? (
        <p className="mt-2 text-xs text-secondary-text">Nenhuma etiqueta cadastrada.</p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        {etiquetas.map(etiqueta => {
          const id = etiqueta.getId()
          return (
            <label
              key={id}
              className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1 text-sm text-primary-text"
            >
              <input
                type="checkbox"
                checked={selecionadas.includes(id)}
                disabled={disabled}
                onChange={() => alternar(id)}
              />
              {etiqueta.getNome()}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
