'use client'

import { useState } from 'react'
import { MdCheck, MdClose, MdDelete, MdEdit } from 'react-icons/md'
import { JiffySidePanelModal } from '@/src/presentation/components/ui/jiffy-side-panel-modal'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import { useEtiquetasPessoa } from '@/src/presentation/hooks/useEtiquetasPessoa'
import { showToast } from '@/src/shared/utils/toast'

interface PainelEtiquetasPessoaProps {
  aberto: boolean
  onFechar: () => void
}

export function PainelEtiquetasPessoa({ aberto, onFechar }: PainelEtiquetasPessoaProps) {
  return (
    <JiffySidePanelModal
      open={aberto}
      onClose={onFechar}
      title="Etiquetas"
      panelClassName="w-[min(28rem,95vw)]"
      closeOnOverlay
      closeOnEscape
    >
      <ConteudoEtiquetas ativo={aberto} />
    </JiffySidePanelModal>
  )
}

function ConteudoEtiquetas({ ativo }: { ativo: boolean }) {
  const { etiquetas, carregando, carregou, erro, criar, renomear, excluir } = useEtiquetasPessoa(ativo)
  const [nomeNova, setNomeNova] = useState('')
  const [criando, setCriando] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [nomeEdicao, setNomeEdicao] = useState('')
  const [salvandoId, setSalvandoId] = useState<string | null>(null)
  const [excluindoId, setExcluindoId] = useState<string | null>(null)

  async function handleCriar() {
    setCriando(true)
    try {
      await criar(nomeNova)
      setNomeNova('')
      showToast.success('Etiqueta criada.')
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : 'Erro ao criar etiqueta')
    } finally {
      setCriando(false)
    }
  }

  async function handleRenomear(id: string) {
    setSalvandoId(id)
    try {
      await renomear(id, nomeEdicao)
      setEditandoId(null)
      showToast.success('Etiqueta atualizada.')
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : 'Erro ao renomear etiqueta')
    } finally {
      setSalvandoId(null)
    }
  }

  async function handleExcluir(id: string) {
    setSalvandoId(id)
    try {
      await excluir(id)
      setExcluindoId(null)
      showToast.success('Etiqueta excluída.')
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : 'Erro ao excluir etiqueta')
    } finally {
      setSalvandoId(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <form
        className="flex gap-2"
        onSubmit={event => {
          event.preventDefault()
          void handleCriar()
        }}
      >
        <input
          value={nomeNova}
          onChange={event => setNomeNova(event.target.value)}
          maxLength={80}
          placeholder="Nome da etiqueta"
          aria-label="Nome da etiqueta"
          className="h-8 flex-1 rounded-lg border border-gray-200 bg-info px-3 text-sm text-primary-text placeholder:text-secondary-text focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={criando || nomeNova.trim().length === 0}
          className="h-8 rounded-lg bg-primary px-4 text-sm font-semibold text-info hover:bg-primary/90 disabled:opacity-60"
        >
          {criando ? 'Salvando...' : 'Adicionar'}
        </button>
      </form>

      {carregando && etiquetas.length === 0 && (
        <div className="flex justify-center py-8">
          <JiffyLoading />
        </div>
      )}

      {erro && <p className="text-center text-sm text-secondary-text">{erro}</p>}

      {carregou && !carregando && !erro && etiquetas.length === 0 && (
        <p className="text-center text-sm text-secondary-text">Nenhuma etiqueta cadastrada.</p>
      )}

      <ul className="flex flex-col gap-2">
        {etiquetas.map(etiqueta => {
          const id = etiqueta.getId()
          const editando = editandoId === id
          const confirmando = excluindoId === id
          const ocupado = salvandoId === id

          return (
            <li key={id} className="rounded-lg border border-gray-200 px-3 py-2">
              {editando ? (
                <form
                  className="flex items-center gap-2"
                  onSubmit={event => {
                    event.preventDefault()
                    void handleRenomear(id)
                  }}
                >
                  <input
                    value={nomeEdicao}
                    onChange={event => setNomeEdicao(event.target.value)}
                    maxLength={80}
                    aria-label={`Renomear ${etiqueta.getNome()}`}
                    className="h-8 flex-1 rounded-lg border border-gray-200 px-3 text-sm focus:border-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={ocupado || nomeEdicao.trim().length === 0}
                    aria-label="Salvar nome"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-primary hover:bg-primary/10 disabled:opacity-60"
                  >
                    <MdCheck size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditandoId(null)}
                    aria-label="Cancelar edição"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-secondary-text hover:bg-gray-100"
                  >
                    <MdClose size={18} />
                  </button>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm text-primary-text">{etiqueta.getNome()}</span>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      aria-label={`Renomear ${etiqueta.getNome()}`}
                      onClick={() => {
                        setExcluindoId(null)
                        setEditandoId(id)
                        setNomeEdicao(etiqueta.getNome())
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-primary hover:bg-primary/10"
                    >
                      <MdEdit size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Excluir ${etiqueta.getNome()}`}
                      onClick={() => {
                        setEditandoId(null)
                        setExcluindoId(id)
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-secondary-text hover:bg-gray-100"
                    >
                      <MdDelete size={18} />
                    </button>
                  </div>
                </div>
              )}

              {confirmando && (
                <div className="mt-2 flex flex-col gap-2">
                  <p className="text-xs text-secondary-text">
                    Excluir esta etiqueta? O vínculo com as pessoas também sai.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setExcluindoId(null)}
                      className="h-8 rounded-lg border border-gray-300 px-3 text-xs font-semibold text-primary-text hover:bg-gray-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => void handleExcluir(id)}
                      className="h-8 rounded-lg bg-primary px-3 text-xs font-semibold text-info hover:bg-primary/90 disabled:opacity-60"
                    >
                      {ocupado ? 'Excluindo...' : 'Excluir'}
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
