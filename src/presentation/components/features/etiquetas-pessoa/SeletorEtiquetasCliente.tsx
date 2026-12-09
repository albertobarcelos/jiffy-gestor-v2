'use client'

import { useMemo, useState } from 'react'
import { MdSearch } from 'react-icons/md'
import { useEtiquetasPessoa } from '@/src/presentation/hooks/useEtiquetasPessoa'
import { JiffyIconSwitch } from '@/src/presentation/components/ui/JiffyIconSwitch'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import { cn } from '@/src/shared/utils/cn'

type AbaEtiqueta = 'vinculados' | 'disponiveis' | 'todos'

const ABAS: AbaEtiqueta[] = ['vinculados', 'disponiveis', 'todos']

const ROTULO_ABA: Record<AbaEtiqueta, string> = {
  vinculados: 'Vinculados',
  disponiveis: 'Disponíveis',
  todos: 'Todos',
}

interface SeletorEtiquetasClienteProps {
  selecionadas: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
  /** Texto da aba Vinculados quando não há nenhuma etiqueta marcada. */
  mensagemSemVinculo?: string
}

export function SeletorEtiquetasCliente({
  selecionadas,
  onChange,
  disabled = false,
  mensagemSemVinculo = 'Nenhuma etiqueta vinculada a este cliente.',
}: SeletorEtiquetasClienteProps) {
  const { etiquetas, carregando, erro } = useEtiquetasPessoa(true)
  const [busca, setBusca] = useState('')
  const [aba, setAba] = useState<AbaEtiqueta>('vinculados')

  const selecionadasSet = useMemo(() => new Set(selecionadas), [selecionadas])

  const contagens = useMemo(() => {
    const vinculados = etiquetas.filter(etiqueta => selecionadasSet.has(etiqueta.getId())).length
    return {
      vinculados,
      disponiveis: Math.max(0, etiquetas.length - vinculados),
      todos: etiquetas.length,
    }
  }, [etiquetas, selecionadasSet])

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return etiquetas.filter(etiqueta => {
      const vinculada = selecionadasSet.has(etiqueta.getId())
      if (aba === 'vinculados' && !vinculada) return false
      if (aba === 'disponiveis' && vinculada) return false
      if (!termo) return true
      return etiqueta.getNome().toLowerCase().includes(termo)
    })
  }, [aba, busca, etiquetas, selecionadasSet])

  function alternar(id: string, ligado: boolean) {
    if (ligado) {
      if (selecionadasSet.has(id)) return
      onChange([...selecionadas, id])
      return
    }
    onChange(selecionadas.filter(item => item !== id))
  }

  const mensagemVazia = busca.trim()
    ? 'Nenhuma etiqueta encontrada.'
    : aba === 'vinculados'
      ? mensagemSemVinculo
      : aba === 'disponiveis'
        ? 'Nenhuma etiqueta disponível.'
        : 'Nenhuma etiqueta cadastrada.'

  return (
    <div className="mr-auto flex h-full min-h-0 w-1/2 flex-col bg-info px-1 py-3 md:px-5">
      <p className="mb-2 shrink-0 text-sm font-semibold text-primary-text">Etiquetas</p>
      <div className="flex min-h-0 flex-1 flex-col rounded-lg border border-[#E6E9F4] bg-white p-2 shadow-[0_10px_30px_rgba(15,23,42,0.08)]">
        <div className="mb-2 flex shrink-0 flex-wrap items-center gap-2">
          <div className="relative min-w-[140px] flex-1">
            <MdSearch
              className="pointer-events-none absolute left-2.5 top-1/2 z-[1] -translate-y-1/2 text-secondary-text"
              size={16}
            />
            <input
              type="text"
              value={busca}
              onChange={event => setBusca(event.target.value)}
              placeholder="Buscar etiqueta..."
              disabled={disabled}
              className="h-8 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-xs text-primary-text placeholder:text-secondary-text focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex h-8 shrink-0 overflow-hidden rounded-lg border border-gray-200 text-xs font-medium">
            {ABAS.map(item => {
              const ativa = aba === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setAba(item)}
                  className={cn(
                    'flex h-full items-center gap-1.5 px-2.5 transition-colors',
                    ativa ? 'bg-primary text-white' : 'bg-white text-secondary-text hover:bg-gray-50'
                  )}
                >
                  <span>{ROTULO_ABA[item]}</span>
                  <span className={cn('tabular-nums', ativa ? 'text-white/80' : 'text-secondary-text/80')}>
                    ({contagens[item]})
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="scrollbar-hide min-h-0 flex-1 overflow-x-hidden overflow-y-auto rounded-lg border border-gray-100 bg-gray-50/50">
          {carregando && etiquetas.length === 0 ? (
            <div className="flex items-center justify-center py-6">
              <JiffyLoading />
            </div>
          ) : erro && etiquetas.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-secondary-text">{erro}</p>
          ) : visiveis.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-secondary-text">{mensagemVazia}</p>
          ) : (
            <ul>
              {visiveis.map(etiqueta => {
                const id = etiqueta.getId()
                const vinculada = selecionadasSet.has(id)
                return (
                  <li
                    key={id}
                    className={cn(
                      'flex items-center justify-between gap-2 px-2 py-1.5 hover:bg-white/80',
                      !vinculada && aba === 'todos' && 'opacity-70'
                    )}
                  >
                    <p className="min-w-0 flex-1 truncate text-xs font-medium text-primary-text">
                      {etiqueta.getNome()}
                    </p>
                    <JiffyIconSwitch
                      checked={vinculada}
                      onChange={event => alternar(id, event.target.checked)}
                      disabled={disabled}
                      label="Vínculo"
                      labelPosition="start"
                      bordered={false}
                      size="xs"
                      className="shrink-0"
                      inputProps={{
                        'aria-label': vinculada
                          ? `Desvincular etiqueta ${etiqueta.getNome()}`
                          : `Vincular etiqueta ${etiqueta.getNome()}`,
                      }}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
