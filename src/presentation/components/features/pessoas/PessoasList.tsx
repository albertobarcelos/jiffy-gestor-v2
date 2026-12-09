'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { PessoaCadastro } from '@/src/domain/entities/PessoaCadastro'
import { useAuthStore } from '@/src/presentation/stores/authStore'
import { fetchGestorApi } from '@/src/presentation/utils/fetchGestorApi'
import { PessoasEtiquetasEntrada } from './PessoasEtiquetasEntrada'
import { PessoasTabsModal, PessoasTabsModalState } from './PessoasTabsModal'
import { MdSearch, MdVisibility } from 'react-icons/md'
import { showToast } from '@/src/shared/utils/toast'
import { formatarTelefoneBr } from '@/src/shared/utils/telefoneBr'
import { documentoClienteExibicao } from '@/src/shared/utils/cpfCnpj'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import { JiffyIconSwitch } from '@/src/presentation/components/ui/JiffyIconSwitch'
import { Tooltip as MuiTooltip } from '@mui/material'

interface PessoasListProps {
  onReload?: () => void
}

const INDICADOR_IE_LABELS: Record<string, string> = {
  '1': 'Contribuinte ICMS',
  '2': 'Contribuinte isento de IE',
  '9': 'Não contribuinte',
}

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

function textoIndicadorIeLista(valor: string | undefined): string {
  if (valor == null || String(valor).trim() === '') return '-'
  const v = String(valor).trim()
  return INDICADOR_IE_LABELS[v] ?? v
}

function textoPapeis(papeis: string[]): string {
  const cliente = papeis.includes('CLIENTE')
  const fornecedor = papeis.includes('FORNECEDOR')
  if (cliente && fornecedor) return 'Cliente e Fornecedor'
  if (cliente) return 'Cliente'
  if (fornecedor) return 'Fornecedor'
  return 'Nenhum'
}

function telefoneListaExibicao(valor: string | undefined): string {
  if (valor == null || valor.trim() === '') return '-'
  return formatarTelefoneBr(valor)
}

function DropdownEtiquetasPessoa({
  etiquetas,
}: {
  etiquetas: { id: string; nome: string }[]
}) {
  if (etiquetas.length === 0) {
    return <span className="text-sm text-secondary-text">-</span>
  }

  const rotulo = etiquetas.length === 1 ? etiquetas[0].nome : `${etiquetas.length} etiquetas`

  return (
    <select
      value=""
      onChange={() => undefined}
      onClick={event => event.stopPropagation()}
      onMouseDown={event => event.stopPropagation()}
      aria-label="Etiquetas da pessoa"
      className="h-8 w-full max-w-[180px] cursor-pointer rounded-lg border border-gray-200 bg-info px-2 text-sm text-primary-text focus:border-primary focus:outline-none"
    >
      <option value="" hidden>
        {rotulo}
      </option>
      {etiquetas.map(etiqueta => (
        <option key={etiqueta.id} value={etiqueta.id}>
          {etiqueta.nome}
        </option>
      ))}
    </select>
  )
}

/**
 * Lista de clientes carregando todos os itens de uma vez
 * Faz requisições sequenciais de 10 em 10 até carregar tudo
 */
export function PessoasList({ onReload }: PessoasListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [clientes, setClientes] = useState<PessoaCadastro[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<'Todos' | 'Ativo' | 'Desativado'>('Ativo')
  const [filtroPapel, setFiltroPapel] = useState<'Todos' | 'CLIENTE' | 'FORNECEDOR' | 'SEM_PAPEL'>('Todos')
  const [etiquetaId, setEtiquetaId] = useState('')
  const [etiquetasFiltro, setEtiquetasFiltro] = useState<{ id: string; nome: string }[]>([])
  const [totalClientes, setTotalClientes] = useState(0)
  const [togglingStatus, setTogglingStatus] = useState<Record<string, boolean>>({})
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const debounceTimerRef = useRef<NodeJS.Timeout | undefined>(undefined)
  const hasLoadedInitialRef = useRef(false)
  const isLoadingRef = useRef(false)
  const lastLoadKeyRef = useRef<string | null>(null)
  const { isAuthenticated } = useAuthStore()

  const searchTextRef = useRef('')
  const filterStatusRef = useRef<'Todos' | 'Ativo' | 'Desativado'>('Ativo')
  const filtroPapelRef = useRef(filtroPapel)
  const etiquetaIdRef = useRef(etiquetaId)

  const [modalState, setModalState] = useState<PessoasTabsModalState>({
    open: false,
    tab: 'pessoa',
    mode: 'create',
  })

  // Atualiza refs quando os valores mudam
  useEffect(() => {
    searchTextRef.current = debouncedSearch
  }, [debouncedSearch])

  useEffect(() => {
    filterStatusRef.current = filterStatus
  }, [filterStatus])

  useEffect(() => {
    filtroPapelRef.current = filtroPapel
  }, [filtroPapel])

  useEffect(() => {
    etiquetaIdRef.current = etiquetaId
  }, [etiquetaId])

  useEffect(() => {
    if (!isAuthenticated) return
    const token = useAuthStore.getState().tenantAuth?.getAccessToken()
    if (!token) return
    void fetchGestorApi('/api/pessoas/etiquetas', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async response => {
        if (!response.ok) return
        const data = await response.json()
        const items = Array.isArray(data.items) ? data.items : []
        setEtiquetasFiltro(
          items.flatMap((item: { id?: string; nome?: string }) =>
            item?.id && item?.nome ? [{ id: item.id, nome: item.nome }] : []
          )
        )
      })
      .catch(() => undefined)
  }, [isAuthenticated])

  // Debounce da busca (500ms)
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

  /**
   * Carrega todos os clientes fazendo requisições sequenciais
   * Continua carregando páginas de 25 em 25 até não haver mais itens
   */
  const loadAllClientes = useCallback(
    async () => {
      const token = useAuthStore.getState().tenantAuth?.getAccessToken()
      if (!token) {
        return
      }

      // Evita requisições duplicadas (ex.: StrictMode/dev + efeitos concorrentes)
      const ativoFilter =
        filterStatusRef.current === 'Ativo'
          ? true
          : filterStatusRef.current === 'Desativado'
            ? false
            : null
      const papelAtual = filtroPapelRef.current
      const etiquetaAtual = etiquetaIdRef.current
      const loadKey = JSON.stringify({
        q: searchTextRef.current || '',
        ativo: ativoFilter,
        papel: papelAtual,
        etiquetaId: etiquetaAtual,
      })
      if (isLoadingRef.current && lastLoadKeyRef.current === loadKey) {
        return
      }
      isLoadingRef.current = true
      lastLoadKeyRef.current = loadKey

      setIsLoading(true)

      try {
        const allFornecedores: PessoaCadastro[] = []
        let currentOffset = 0
        let hasMore = true
        let totalCount = 0

        const PAGE_SIZE = 25

        // Loop para carregar todas as páginas
        while (hasMore) {
          const params = new URLSearchParams({
            limit: PAGE_SIZE.toString(),
            offset: currentOffset.toString(),
          })

          if (searchTextRef.current) {
            params.append('q', searchTextRef.current)
          }

          if (ativoFilter !== null) {
            params.append('ativo', ativoFilter.toString())
          }
          if (papelAtual === 'CLIENTE' || papelAtual === 'FORNECEDOR') {
            params.append('papel', papelAtual)
          }
          if (papelAtual === 'SEM_PAPEL') {
            params.append('semPapel', 'true')
          }
          if (etiquetaAtual) {
            params.append('etiquetaId', etiquetaAtual)
          }

          const response = await fetchGestorApi(`/api/pessoas/cadastros?${params.toString()}`, {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          })

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}))
            const errorMessage = errorData.error || `Erro ${response.status}: ${response.statusText}`
            throw new Error(errorMessage)
          }

          const data = await response.json()
          const rawItems = Array.isArray(data.items) ? data.items : []
          const newClientes = rawItems.map((item: any) => PessoaCadastro.fromJSON(item))

          allFornecedores.push(...newClientes)

          if (currentOffset === 0) {
            const totalInformado = Number(data.count)
            totalCount = Number.isFinite(totalInformado) ? totalInformado : rawItems.length
          }

          const proximoOffset = currentOffset + rawItems.length
          hasMore =
            rawItems.length === PAGE_SIZE &&
            proximoOffset < totalCount &&
            proximoOffset > currentOffset
          currentOffset = proximoOffset
        }

        // Atualiza o estado com todos os itens carregados
        setClientes(allFornecedores)
        setTotalClientes(totalCount)
      } catch (error) {
        console.error('Erro ao carregar pessoas:', error)
        setClientes([])
        setTotalClientes(0)
      } finally {
        hasLoadedInitialRef.current = true
        setIsLoading(false)
        isLoadingRef.current = false
      }
    },
    []
  )

  // Carrega clientes quando autenticar e quando busca/filtro mudam (fonte única de verdade)
  useEffect(() => {
    if (!isAuthenticated) return
    const token = useAuthStore.getState().tenantAuth?.getAccessToken()
    if (!token) return

    loadAllClientes()
  }, [isAuthenticated, debouncedSearch, filterStatus, filtroPapel, etiquetaId, loadAllClientes])

  const handleStatusChange = () => {
    loadAllClientes()
    onReload?.()
  }

  const handleModalReload = () => {
    loadAllClientes()
    onReload?.()
  }

  const handleAdd = useCallback(() => {
    setModalState({ open: true, tab: 'pessoa', mode: 'create' })
    const currentSearchParams = new URLSearchParams(Array.from(searchParams.entries()))
    currentSearchParams.set('modalPessoaOpen', 'true')
    router.replace(`${pathname}?${currentSearchParams.toString()}`, { scroll: false })
  }, [router, searchParams, pathname])

  const handleEdit = useCallback((pessoaId: string) => {
    setModalState({ open: true, tab: 'pessoa', mode: 'edit', pessoaId })
    const currentSearchParams = new URLSearchParams(Array.from(searchParams.entries()))
    currentSearchParams.set('modalPessoaOpen', 'true')
    router.replace(`${pathname}?${currentSearchParams.toString()}`, { scroll: false })
  }, [router, searchParams, pathname])

  const handleView = useCallback((pessoaId: string) => {
    setModalState({ open: true, tab: 'visualizar', mode: 'view', pessoaId })
    const currentSearchParams = new URLSearchParams(Array.from(searchParams.entries()))
    currentSearchParams.set('modalPessoaOpen', 'true')
    router.replace(`${pathname}?${currentSearchParams.toString()}`, { scroll: false })
  }, [router, searchParams, pathname])

  const closeTabsModal = useCallback(() => {
    setModalState((prev) => ({ ...prev, open: false }))

    const currentSearchParams = new URLSearchParams(Array.from(searchParams.entries()))
    currentSearchParams.delete('modalPessoaOpen')
    router.replace(`${pathname}?${currentSearchParams.toString()}`, { scroll: false })
    router.refresh()
    loadAllClientes()
    onReload?.()
  }, [router, searchParams, pathname, loadAllClientes, onReload])

  /**
   * Atualiza o status do cliente diretamente na lista
   */
  const handleToggleClienteStatus = useCallback(
    async (pessoa: PessoaCadastro, novoStatus: boolean) => {
      const token = useAuthStore.getState().tenantAuth?.getAccessToken()
      if (!token) {
        showToast.error('Token não encontrado. Faça login novamente.')
        return
      }

      const pessoaId = pessoa.getId()
      const previousClientes = clientes

      setTogglingStatus((prev) => ({ ...prev, [pessoaId]: true }))
      // Atualização otimista
      setClientes((prev) =>
        prev.map((item) => {
          if (item.getId() === pessoaId) {
            // Cria uma nova instância do Cliente com o status atualizado
            return PessoaCadastro.fromJSON({
              ...item.toJSON(),
              ativo: novoStatus,
            })
          }
          return item
        })
      )

      try {
        const response = await fetchGestorApi(`/api/pessoas/cadastros/${pessoaId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ ativo: novoStatus }),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.message || 'Erro ao atualizar pessoa')
        }

        showToast.success(
          novoStatus ? 'Pessoa ativada com sucesso!' : 'Pessoa desativada com sucesso!'
        )
        await loadAllClientes()
        onReload?.()
      } catch (error: any) {
        console.error('Erro ao atualizar status do fornecedor:', error)
        showToast.error(error.message || 'Erro ao atualizar status da pessoa')
        // Reverte a atualização otimista em caso de erro
        setClientes([...previousClientes])
      } finally {
        setTogglingStatus((prev) => {
          const { [pessoaId]: _, ...rest } = prev
          return rest
        })
      }
    },
    [ clientes, loadAllClientes, onReload]
  )

  return (
    <div className="flex flex-col h-full">
      {/* Header com título e botão */}
      <div className="md:px-[30px] px-1 py-1 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="w-1/2 md:pl-5">
            <p className="text-primary md:text-lg text-sm font-semibold">
              Pessoas cadastradas
            </p>
            <p className="text-tertiary md:text-[22px] text-sm font-normal">
              Total {clientes.length} de {totalClientes}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PessoasEtiquetasEntrada />
            <button
              onClick={handleAdd}
              className="h-8 px-[30px] bg-primary text-info rounded-lg font-semibold text-sm flex items-center gap-2 hover:bg-primary/90 transition-colors"
            >
              Novo
              <span className="text-lg">+</span>
            </button>
          </div>
        </div>
      </div>

      <div className="h-[4px] border-t-2 border-primary/70 flex-shrink-0"></div>
      <div className="flex gap-3 p-1 items-start justify-start">
        <div className="flex flex-row justify-start items-start gap-2">
            <div className="relative flex-col h-8 min-w-[300px] max-w-[360px]">
              <MdSearch
                className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-text"
                size={18}
              />
              <input
                id="clientes-search"
                type="text"
                placeholder="Pesquisar pessoa..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className="w-full h-full pl-11 pr-4 rounded-lg border border-gray-200 bg-info text-primary-text placeholder:text-secondary-text focus:outline-none focus:border-primary text-sm "
              />
            </div>
          </div>

          <div className="w-full sm:w-[180px] flex flex-row justify-start items-center gap-2">
            <label className="text-xs font-semibold text-secondary-text mb-1 block">
              Papel
            </label>
            <select
              value={filtroPapel}
              onChange={event =>
                setFiltroPapel(event.target.value as 'Todos' | 'CLIENTE' | 'FORNECEDOR' | 'SEM_PAPEL')
              }
              className="w-full h-8 px-3 rounded-lg border border-gray-200 bg-info text-primary-text focus:outline-none focus:border-primary text-sm"
            >
              <option value="Todos">Todos</option>
              <option value="CLIENTE">Cliente</option>
              <option value="FORNECEDOR">Fornecedor</option>
              <option value="SEM_PAPEL">Sem papel</option>
            </select>
          </div>
          <div className="w-full sm:w-[180px] flex flex-row justify-start items-center gap-2">
            <label className="text-xs font-semibold text-secondary-text mb-1 block">
              Etiqueta
            </label>
            <select
              value={etiquetaId}
              onChange={event => setEtiquetaId(event.target.value)}
              className="w-full h-8 px-3 rounded-lg border border-gray-200 bg-info text-primary-text focus:outline-none focus:border-primary text-sm"
            >
              <option value="">Todas</option>
              {etiquetasFiltro.map(etiqueta => (
                <option key={etiqueta.id} value={etiqueta.id}>
                  {etiqueta.nome}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-[160px] flex flex-row justify-start items-center gap-2">
            <label className="text-xs font-semibold text-secondary-text mb-1 block">
              Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'Todos' | 'Ativo' | 'Desativado')
              }
              className="w-full h-8 px-5 rounded-lg border border-gray-200 bg-info text-primary-text focus:outline-none focus:border-primary text-sm "
            >
              <option value="Todos">Todos</option>
              <option value="Ativo">Ativo</option>
              <option value="Desativado">Desativado</option>
            </select>
          </div>
        </div>

      {/* Cabeçalho da tabela */}
      <div className="md:px-[0px] mt-0 flex-shrink-0">
        <div className="h-10 bg-custom-2 rounded-lg px-4 flex items-center gap-2">
          <div className="flex-[2.5] font-semibold md:text-sm text-xs text-primary-text">
            Nome
          </div>
          <div className="flex-[1.5] font-semibold text-sm text-primary-text hidden md:flex">
            Papéis
          </div>
          <div className="flex-[1.5] font-semibold text-sm text-primary-text hidden md:flex">
            CPF/CNPJ
          </div>
          <div className="flex-[1.5] font-semibold text-sm text-primary-text hidden md:flex min-w-0">
            Indicador IE
          </div>
          <div className="flex-[1.5] font-semibold text-sm text-primary-text hidden md:flex min-w-0">
            Inscrição est.
          </div>
          <div className="md:flex-[2] flex-[1.5] font-semibold md:text-sm text-xs text-center md:text-start text-primary-text">
            Telefone
          </div>
          <div className="flex-[2] font-semibold text-sm text-primary-text hidden md:flex">
            Email
          </div>
          <div className="flex-[1.5] font-semibold text-sm text-primary-text hidden md:flex">
            Etiquetas
          </div>
          <div className="flex-[1] md:text-center text-end font-semibold md:text-sm text-xs text-primary-text">
            Status
          </div>
        </div>
      </div>

      {/* Lista de clientes com scroll */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto md:px-[0px] px-1 mt-1 scrollbar-hide"
        style={{ maxHeight: 'calc(100vh - 300px)' }}
      >
        {/* Loading inicial */}
        {(isLoading || !hasLoadedInitialRef.current) && clientes.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <JiffyLoading />
          </div>
        )}

        {clientes.length === 0 && !isLoading && hasLoadedInitialRef.current && (
          <div className="flex flex-col items-center justify-center gap-4 py-12">
            <p className="text-secondary-text">Nenhuma pessoa encontrada.</p>
            <button
              type="button"
              onClick={handleAdd}
              className="h-8 px-[30px] bg-primary text-info rounded-lg font-semibold text-sm hover:bg-primary/90 transition-colors"
            >
              Cadastrar nova pessoa
            </button>
          </div>
        )}

        {clientes.map((cliente, index) => {
          // Handler para abrir edição ao clicar na linha
          const handleRowClick = () => {
            handleEdit(cliente.getId())
          }

          const isZebraEven = index % 2 === 0
          const bgClass = isZebraEven ? 'bg-gray-50' : 'bg-white'

          return (
          <div
            key={cliente.getId()}
            onClick={handleRowClick}
            className={`${bgClass} rounded-lg md:px-4 py-2 mb-1 flex items-center hover:bg-secondary-bg/15 cursor-pointer`}
          >
            <div className="flex-[2.5] font-normal md:text-sm text-xs text-primary-text flex items-center">
              <span>{cliente.getNome()}</span>
            </div>
            <div className="flex-[1.5] text-sm text-secondary-text hidden md:flex">
              {textoPapeis(cliente.getPapeis())}
            </div>
            <div className="flex-[1.5] text-sm text-secondary-text hidden md:flex">
              {documentoClienteExibicao(cliente.getCpf(), cliente.getCnpj())}
            </div>
            <MuiTooltip
              title={textoIndicadorIeLista(cliente.getIndicadorInscricaoEstadual())}
              placement="bottom"
              slotProps={TOOLTIP_SLOT_PROPS}
            >
              <div className="flex-[1.5] text-sm text-secondary-text hidden md:flex min-w-0 items-center">
                <span className="truncate">
                  {textoIndicadorIeLista(cliente.getIndicadorInscricaoEstadual())}
                </span>
              </div>
            </MuiTooltip>
            <MuiTooltip
              title={cliente.getInscricaoEstadual()?.trim() || '-'}
              placement="bottom"
              slotProps={TOOLTIP_SLOT_PROPS}
            >
              <div className="flex-[1.5] text-sm text-secondary-text hidden md:flex min-w-0 items-center">
                <span className="truncate">{cliente.getInscricaoEstadual()?.trim() || '-'}</span>
              </div>
            </MuiTooltip>
            <div className="md:flex-[2] flex-[1.5] md:text-sm text-xs text-center md:text-start text-secondary-text">
              {telefoneListaExibicao(cliente.getTelefone())}
            </div>
            <div className="flex-[2] text-sm text-secondary-text hidden md:flex">
              {cliente.getEmail() || '-'}
            </div>
            <div
              className="hidden min-w-0 flex-[1.5] items-center md:flex"
              onClick={event => event.stopPropagation()}
              onMouseDown={event => event.stopPropagation()}
            >
              <DropdownEtiquetasPessoa etiquetas={cliente.getEtiquetas()} />
            </div>
            <MuiTooltip
              title={cliente.isAtivo() ? 'Pessoa ativa' : 'Pessoa desativada'}
              placement="bottom"
              slotProps={TOOLTIP_SLOT_PROPS}
            >
              <div
                className="flex-[1] flex md:justify-center justify-end"
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
                onTouchStart={e => e.stopPropagation()}
              >
                <JiffyIconSwitch
                  checked={cliente.isAtivo()}
                  onChange={event => {
                    event.stopPropagation()
                    handleToggleClienteStatus(cliente, event.target.checked)
                  }}
                  disabled={!!togglingStatus[cliente.getId()]}
                  bordered={false}
                  size="sm"
                  className="shrink-0"
                  inputProps={{
                    'aria-label': cliente.isAtivo() ? 'Desativar pessoa' : 'Ativar pessoa',
                    onClick: e => e.stopPropagation(),
                  }}
                />
              </div>
            </MuiTooltip>
          </div>
          )
        })}

        {isLoading && clientes.length > 0 && (
          <div className="flex justify-center py-4">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      <PessoasTabsModal
        state={modalState}
        onClose={closeTabsModal}
        onTabChange={(tab) => setModalState({ ...modalState, tab })}
        onReload={handleModalReload}
      />
    </div>
  )
}

