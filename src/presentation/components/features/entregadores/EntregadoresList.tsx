'use client'

import { useEffect, useRef, useState } from 'react'
import { MdDelete, MdLock, MdQrCode2, MdSearch } from 'react-icons/md'
import { Tooltip as MuiTooltip } from '@mui/material'
import { useQueryClient } from '@tanstack/react-query'
import type {
  EntregadorCadastroResumo,
  FiltroStatusEntregadorCadastro,
} from '@/src/application/dto/delivery/EntregadorCadastroDTO'
import { useTenantEmpresaId } from '@/src/presentation/hooks/useTenantQueryKey'
import { invalidarQueriesEntregadores } from '@/src/presentation/components/features/pedidos/hooks/data/useEntregadoresQuery'
import {
  useAlterarStatusEntregadorCadastro,
  useEntregadoresCadastroLista,
  useExcluirEntregadorCadastro,
} from '@/src/presentation/hooks/useEntregadoresCadastroLista'
import { showToast } from '@/src/shared/utils/toast'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import {
  ListErrorState,
  mensagemDeErroLista,
} from '@/src/presentation/components/ui/ListErrorState'
import { JiffyIconSwitch } from '@/src/presentation/components/ui/JiffyIconSwitch'
import { formatarTelefoneBr } from '@/src/shared/utils/telefoneBr'
import { EntregadorDeliveryModal } from './EntregadorDeliveryModal'
import { EntregadorSenhaDialog } from './EntregadorSenhaDialog'
import { EntregadorPwaQrDialog } from './EntregadorPwaQrDialog'
import { EntregadorDialogExclusao } from './EntregadorDialogExclusao'

const LISTA_GRADE =
  'grid w-full min-w-0 grid-cols-[minmax(0,1fr)_3rem_2.75rem_1.75rem] items-center gap-x-2 md:grid-cols-[minmax(0,1.4fr)_minmax(8rem,1fr)_4.5rem_3.5rem_1.75rem] md:gap-x-2.5'

const TOOLTIP_SLOT_PROPS = {
  tooltip: {
    sx: {
      bgcolor: '#ffffff',
      color: '#111827',
      border: '1px solid #e5e7eb',
      boxShadow: 2,
      fontSize: '0.8125rem',
    },
  },
} as const

function telefoneListaExibicao(valor?: string | null): string {
  if (!valor?.trim()) return '-'
  return formatarTelefoneBr(valor) || valor
}

export function EntregadoresList() {
  const queryClient = useQueryClient()
  const empresaId = useTenantEmpresaId()
  const [searchText, setSearchText] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<FiltroStatusEntregadorCadastro>('Ativo')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deletingNome, setDeletingNome] = useState<string | null>(null)
  const [senhaEntregadorId, setSenhaEntregadorId] = useState<string | null>(null)
  const [senhaEntregadorNome, setSenhaEntregadorNome] = useState<string | null>(null)
  const [pwaQrAberto, setPwaQrAberto] = useState(false)
  const [ativoOtimista, setAtivoOtimista] = useState<Record<string, boolean>>({})

  const debounceTimerRef = useRef<NodeJS.Timeout | undefined>(undefined)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedSearch(searchText)
    }, 500)

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [searchText])

  const listaQuery = useEntregadoresCadastroLista(debouncedSearch.trim(), filterStatus)
  const alterarStatus = useAlterarStatusEntregadorCadastro()
  const excluirCadastro = useExcluirEntregadorCadastro()

  const entregadores = (listaQuery.data?.items ?? []).map(item =>
    ativoOtimista[item.id] === undefined ? item : { ...item, ativo: ativoOtimista[item.id] }
  )
  const total = listaQuery.data?.total ?? 0
  const isLoading = listaQuery.isLoading
  const jaCarregou = listaQuery.isFetched || listaQuery.isError

  useEffect(() => {
    if (!listaQuery.error) return
    showToast.error(
      listaQuery.error instanceof Error ? listaQuery.error.message : 'Erro ao listar entregadores'
    )
  }, [listaQuery.error])

  const abrirCriar = () => {
    setEditingId(null)
    setModalOpen(true)
  }

  const abrirEditar = (id: string) => {
    setEditingId(id)
    setModalOpen(true)
  }

  const fecharModal = () => {
    setModalOpen(false)
    setEditingId(null)
  }

  const handleSalvo = () => {
    fecharModal()
    invalidarQueriesEntregadores(queryClient, empresaId)
  }

  const abrirSenha = (entregador: EntregadorCadastroResumo) => {
    setSenhaEntregadorId(entregador.id)
    setSenhaEntregadorNome(entregador.nome?.trim() || null)
  }

  const fecharSenha = () => {
    setSenhaEntregadorId(null)
    setSenhaEntregadorNome(null)
  }

  const handleToggleAtivo = (entregador: EntregadorCadastroResumo, novoAtivo: boolean) => {
    if (entregador.ativo === novoAtivo) return

    setAtivoOtimista(prev => ({ ...prev, [entregador.id]: novoAtivo }))
    alterarStatus.mutate(
      { id: entregador.id, ativo: novoAtivo },
      {
        onSuccess: () => {
          showToast.success(novoAtivo ? 'Entregador ativado.' : 'Entregador desativado.')
        },
        onError: error => {
          showToast.error(error instanceof Error ? error.message : 'Erro ao atualizar status')
        },
        onSettled: () => {
          setAtivoOtimista(prev => {
            const { [entregador.id]: _, ...rest } = prev
            return rest
          })
        },
      }
    )
  }

  const solicitarExclusao = (entregador: EntregadorCadastroResumo) => {
    setDeletingId(entregador.id)
    setDeletingNome(entregador.nome?.trim() || null)
    setConfirmDeleteOpen(true)
  }

  const fecharExclusao = () => {
    if (excluirCadastro.isPending) return
    setConfirmDeleteOpen(false)
    setDeletingId(null)
    setDeletingNome(null)
  }

  const confirmarExclusao = () => {
    if (!deletingId) return
    excluirCadastro.mutate(deletingId, {
      onSuccess: () => {
        showToast.success('Entregador excluído.')
        setConfirmDeleteOpen(false)
        setDeletingId(null)
        setDeletingNome(null)
      },
      onError: error => {
        showToast.error(error instanceof Error ? error.message : 'Erro ao excluir entregador')
      },
    })
  }

  return (
    <div className="flex h-full min-w-0 w-full flex-col">
      <div className="flex-shrink-0 px-1 pb-1 pt-1 md:px-6">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-primary md:text-xl">
              Entregadores Cadastrados
            </p>
            <p className="text-sm font-medium text-tertiary md:text-[22px]">
              Total {entregadores.length} de {total}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <MuiTooltip title="QR Code do app (PWA)" placement="bottom" slotProps={TOOLTIP_SLOT_PROPS}>
              <button
                type="button"
                aria-label="Mostrar QR Code do app do entregador"
                onClick={() => setPwaQrAberto(true)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/30 bg-info text-primary transition-colors hover:bg-primary/10"
              >
                <MdQrCode2 className="h-5 w-5" />
              </button>
            </MuiTooltip>
            <button
              type="button"
              onClick={abrirCriar}
              className="flex h-8 items-center gap-2 rounded-lg bg-primary px-2 text-sm font-semibold text-info transition-colors hover:bg-primary/90 md:px-[30px]"
            >
              Novo
              <span className="text-lg">+</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-shrink-0 gap-3 px-1 py-1 md:px-[20px]">
        <div className="min-w-0 flex-1 border-t-2 border-primary/70">
          <div className="mt-2 flex flex-wrap items-start gap-3">
            <div className="relative h-8 min-w-0 max-w-[360px] flex-1 basis-[180px]">
              <MdSearch
                className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-text"
                size={18}
              />
              <input
                id="entregadores-search"
                type="text"
                placeholder="Pesquisar entregador..."
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                className="h-full w-full rounded-lg border border-gray-200 bg-info pl-11 pr-4 text-sm text-primary-text placeholder:text-secondary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div className="mt-0 flex w-full min-w-0 items-center gap-2 sm:w-[220px] sm:shrink-0">
              <label className="block text-xs font-semibold text-secondary-text">Status</label>
              <select
                value={filterStatus}
                onChange={e =>
                  setFilterStatus(e.target.value as FiltroStatusEntregadorCadastro)
                }
                className="h-8 w-full rounded-lg border border-gray-200 bg-info px-5 text-sm text-primary-text focus:border-primary focus:outline-none"
              >
                <option value="Todos">Todos</option>
                <option value="Ativo">Ativo</option>
                <option value="Desativado">Desativado</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-0 min-w-0 flex-shrink-0 px-1 md:px-[20px]">
        <div className={`${LISTA_GRADE} h-10 rounded-lg bg-custom-2 px-2 md:px-4`}>
          <div className="min-w-0 text-xs font-semibold text-primary-text md:text-sm">
            Nome
          </div>
          <div className="hidden min-w-0 text-xs font-semibold text-primary-text md:block md:text-sm">
            Telefone
          </div>
          <div className="text-center text-[10px] font-semibold leading-tight text-primary-text md:text-sm">
            <span className="hidden whitespace-nowrap md:inline">Ativo</span>
          </div>
          <div className="text-center text-[10px] font-semibold leading-tight text-primary-text md:text-sm">
            <span className="hidden whitespace-nowrap md:inline">Senha</span>
          </div>
          <div aria-hidden className="min-w-0" />
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="mt-1 min-w-0 flex-1 overflow-x-hidden overflow-y-auto px-1 scrollbar-hide md:px-[20px]"
        style={{ maxHeight: 'calc(100vh - 300px)' }}
      >
        {(isLoading || !jaCarregou) && entregadores.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 py-12">
            <JiffyLoading />
          </div>
        )}

        {entregadores.length === 0 && !isLoading && jaCarregou && listaQuery.isError && (
          <ListErrorState
            mensagem={mensagemDeErroLista(
              listaQuery.error,
              'Não foi possível carregar os entregadores.'
            )}
            onRetry={() => {
              void listaQuery.refetch()
            }}
          />
        )}

        {entregadores.length === 0 && !isLoading && jaCarregou && !listaQuery.isError && (
          <div className="flex items-center justify-center py-12">
            <p className="text-secondary-text">Nenhum entregador encontrado.</p>
          </div>
        )}

        {entregadores.map((entregador, index) => {
          const isZebraEven = index % 2 === 0
          const bgClass = isZebraEven ? 'bg-gray-50' : 'bg-white'
          const toggling = ativoOtimista[entregador.id] !== undefined

          return (
            <div
              key={entregador.id}
              onClick={() => abrirEditar(entregador.id)}
              className={`${LISTA_GRADE} ${bgClass} mb-1 cursor-pointer rounded-lg px-2 py-2 hover:bg-secondary-bg/15 md:px-4`}
            >
              <div className="min-w-0 truncate text-xs font-normal text-primary-text md:text-sm">
                {entregador.nome?.trim() || '-'}
              </div>
              <div className="hidden min-w-0 truncate text-xs text-secondary-text md:block md:text-sm">
                {telefoneListaExibicao(entregador.telefone)}
              </div>
              <div
                className="flex justify-center"
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
                onTouchStart={e => e.stopPropagation()}
              >
                <MuiTooltip
                  title={entregador.ativo ? 'Entregador ativo' : 'Entregador desativado'}
                  placement="bottom"
                  slotProps={TOOLTIP_SLOT_PROPS}
                >
                  <span className="inline-flex">
                    <JiffyIconSwitch
                      checked={entregador.ativo}
                      onChange={e => {
                        e.stopPropagation()
                        handleToggleAtivo(entregador, e.target.checked)
                      }}
                      disabled={toggling}
                      bordered={false}
                      size="sm"
                      className="shrink-0 px-0 py-0"
                      inputProps={{
                        'aria-label': entregador.ativo
                          ? 'Desativar entregador'
                          : 'Ativar entregador',
                        onClick: e => e.stopPropagation(),
                      }}
                    />
                  </span>
                </MuiTooltip>
              </div>
              <div
                className="flex justify-center"
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
                onTouchStart={e => e.stopPropagation()}
              >
                <MuiTooltip title="Alterar senha do app" placement="bottom" slotProps={TOOLTIP_SLOT_PROPS}>
                  <button
                    type="button"
                    aria-label="Alterar senha do app"
                    onClick={() => abrirSenha(entregador)}
                    className="flex h-7 w-7 items-center justify-center rounded transition-colors hover:bg-primary/10"
                  >
                    <MdLock className="h-4 w-4 text-primary" />
                  </button>
                </MuiTooltip>
              </div>
              <div
                className="flex justify-center"
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
                onTouchStart={e => e.stopPropagation()}
              >
                {!entregador.ativo ? (
                  <MuiTooltip title="Excluir entregador" placement="bottom" slotProps={TOOLTIP_SLOT_PROPS}>
                    <button
                      type="button"
                      aria-label="Excluir entregador"
                      disabled={excluirCadastro.isPending && deletingId === entregador.id}
                      onClick={() => solicitarExclusao(entregador)}
                      className="flex h-7 w-7 items-center justify-center rounded transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <MdDelete className="h-4 w-4 text-red-500" />
                    </button>
                  </MuiTooltip>
                ) : null}
              </div>
            </div>
          )
        })}

        {listaQuery.isFetching && entregadores.length > 0 && (
          <div className="flex justify-center py-4">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        )}
      </div>

      <EntregadorDeliveryModal
        open={modalOpen}
        entregadorId={editingId}
        onClose={fecharModal}
        onSalvo={handleSalvo}
        onAbrirPwaQr={() => setPwaQrAberto(true)}
      />

      <EntregadorPwaQrDialog open={pwaQrAberto} onClose={() => setPwaQrAberto(false)} />

      <EntregadorSenhaDialog
        open={Boolean(senhaEntregadorId)}
        entregadorId={senhaEntregadorId}
        entregadorNome={senhaEntregadorNome}
        onClose={fecharSenha}
        onSalvo={fecharSenha}
      />

      <EntregadorDialogExclusao
        aberto={confirmDeleteOpen}
        nome={deletingNome}
        excluindo={excluirCadastro.isPending}
        onCancelar={fecharExclusao}
        onConfirmar={confirmarExclusao}
      />
    </div>
  )
}
