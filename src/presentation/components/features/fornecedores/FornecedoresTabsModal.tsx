'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  JiffySidePanelModal,
  type JiffySidePanelFooterActions,
} from '@/src/presentation/components/ui/jiffy-side-panel-modal'
import { MENU_WIDE_PANEL_CLASS } from '@/src/presentation/components/features/menus/menuPanelConstants'
import { NovoFornecedor, type NovoFornecedorHandle } from './NovoFornecedor'
import { VisualizarFornecedor } from './VisualizarFornecedor'
import { showToast } from '@/src/shared/utils/toast'

type TabKey = 'fornecedor' | 'visualizar'

const CLIENTE_TABS_FORM_ID = 'cliente-tabs-modal-form'

export interface FornecedoresTabsModalState {
  open: boolean
  tab: TabKey
  mode: 'create' | 'edit' | 'view'
  fornecedorId?: string
}

interface FornecedoresTabsModalProps {
  state: FornecedoresTabsModalState
  onClose: () => void
  onReload?: () => void
  onTabChange: (tab: TabKey) => void
  /**
   * Empilha acima de outros painéis (ex.: Novo Pedido ~1400, moradas ~1500–1600).
   * @default 1300
   */
  zIndex?: number
}

export function FornecedoresTabsModal({
  state,
  onClose,
  onReload,
  onTabChange,
  zIndex = 1300,
}: FornecedoresTabsModalProps) {
  const fornecedorId = state.fornecedorId
  const clienteRef = useRef<NovoFornecedorHandle>(null)

  const handleEdit = useCallback(() => {
    onTabChange('fornecedor')
  }, [onTabChange])

  const title = useMemo(() => {
    if (state.tab === 'visualizar') return 'Visualizar Fornecedor'
    if (state.mode === 'create') return 'Novo Fornecedor'
    return 'Editar Fornecedor'
  }, [state.tab, state.mode])

  const [embedFormState, setEmbedFormState] = useState({
    isSubmitting: false,
    canSubmit: false,
  })

  /** Confirmação ao fechar com alterações não salvas (`PADRAO_MODAL_SAIR_SEM_SALVAR`). */
  const [confirmExitOpen, setConfirmExitOpen] = useState(false)

  const [formSession, setFormSession] = useState(0)
  const prevPainelAbertoRef = useRef(false)

  useEffect(() => {
    if (state.open && !prevPainelAbertoRef.current) {
      setFormSession(s => s + 1)
    }
    prevPainelAbertoRef.current = state.open
  }, [state.open])

  useEffect(() => {
    if (!state.open) {
      setConfirmExitOpen(false)
    }
  }, [state.open])

  const isActiveFormDirty = useCallback(() => {
    if (state.tab !== 'fornecedor') return false
    return Boolean(clienteRef.current?.isDirty?.())
  }, [state.tab])

  const handleRequestClose = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (isActiveFormDirty()) {
          setConfirmExitOpen(true)
          return
        }
        onClose()
      })
    })
  }, [onClose, isActiveFormDirty])

  const handleConfirmDiscardExit = useCallback(() => {
    setConfirmExitOpen(false)
    onClose()
  }, [onClose])

  const handleCancelDiscardExit = useCallback(() => {
    setConfirmExitOpen(false)
  }, [])

  const handleSaveAndCloseFromConfirm = useCallback(() => {
    setConfirmExitOpen(false)
    void clienteRef.current?.saveClienteAndClose?.()
  }, [])

  const handleTabClick = useCallback(
    (key: TabKey) => {
      if (key === 'visualizar' && state.tab === 'fornecedor') {
        if (Boolean(clienteRef.current?.isDirty?.())) {
          showToast.warning(
            'Salve ou descarte as alterações na aba Fornecedor antes de abrir Visualizar.'
          )
          return
        }
      }
      onTabChange(key)
    },
    [onTabChange, state.tab]
  )

  const footerActions = useMemo((): JiffySidePanelFooterActions => {
    if (state.tab === 'visualizar') {
      return {
        barActionOrder: ['cancel', 'save'],
        showCancel: true,
        cancelVariant: 'primaryTint10',
        cancelLabel: 'Fechar',
        onCancel: handleRequestClose,
        showSave: true,
        saveLabel: 'Editar',
        onSave: handleEdit,
      }
    }

    const saving = embedFormState.isSubmitting
    const disabled = !embedFormState.canSubmit || embedFormState.isSubmitting
    return {
      barActionOrder: ['cancel', 'save'],
      showCancel: true,
      cancelLabel: 'Fechar',
      cancelVariant: 'primaryTint10',
      onCancel: handleRequestClose,
      showSave: true,
      saveLabel: 'Salvar',
      onSave: () => {
        void clienteRef.current?.saveCliente?.()
      },
      saveLoading: saving,
      saveDisabled: disabled,
    }
  }, [state.tab, embedFormState, handleRequestClose, handleEdit])

  return (
    <>
      <JiffySidePanelModal
        open={state.open}
        onClose={handleRequestClose}
        title={title}
        zIndex={zIndex}
        scrollableBody={false}
        footerVariant="bar"
        panelClassName={MENU_WIDE_PANEL_CLASS}
        footerActions={footerActions}
        tabsSlot={
          <div className="flex flex-wrap gap-1 px-2 pb-0">
            {[
              { key: 'fornecedor' as TabKey, label: 'Fornecedor', disabled: false },
              {
                key: 'visualizar' as TabKey,
                label: 'Visualizar',
                disabled: state.mode === 'create' || !fornecedorId,
              },
            ].map(tab => (
              <button
                key={tab.key}
                type="button"
                disabled={tab.disabled}
                onClick={() => !tab.disabled && handleTabClick(tab.key)}
                className={`rounded-t-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  state.tab === tab.key
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-secondary-text hover:bg-gray-200'
                } ${tab.disabled ? 'cursor-not-allowed opacity-50' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {state.tab === 'fornecedor' ? (
            <NovoFornecedor
              ref={clienteRef}
              key={`cliente-${fornecedorId ?? 'new'}-${state.mode}-sess-${formSession}`}
              fornecedorId={state.mode === 'create' ? undefined : fornecedorId}
              isEmbedded
              hideEmbeddedHeader
              embeddedFormId={CLIENTE_TABS_FORM_ID}
              hideEmbeddedFormActions
              onEmbedFormStateChange={setEmbedFormState}
              onClose={handleRequestClose}
              onSaved={() => {
                onReload?.()
              }}
              onCloseAfterSave={() => {
                onClose()
              }}
            />
          ) : null}
          {state.tab === 'visualizar' && fornecedorId ? (
            <VisualizarFornecedor
              fornecedorId={fornecedorId}
              isEmbedded
              hideEmbeddedHeader
              onClose={handleRequestClose}
              onEdit={handleEdit}
            />
          ) : null}
        </div>
      </JiffySidePanelModal>

      {confirmExitOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 flex items-center justify-center bg-black/50 md:p-4"
              style={{ zIndex: zIndex + 100 }}
              role="presentation"
            >
              <div
                className="w-[85vw] max-w-[85vw] rounded-lg bg-white p-6 shadow-lg md:w-auto md:max-w-md"
                role="dialog"
                aria-modal="true"
                aria-labelledby="clientes-tabs-modal-exit-title"
              >
                <h3
                  id="clientes-tabs-modal-exit-title"
                  className="mb-4 text-lg font-semibold text-primary-text"
                >
                  Alterações não salvas
                </h3>
                <p className="mb-6 text-sm text-secondary-text">
                  Você pode salvar antes de sair ou descartar as alterações.
                </p>
                <div className="mb-2 flex flex-col justify-between sm:flex-row sm:flex-wrap sm:justify-between">
                  <button
                    type="button"
                    onClick={handleCancelDiscardExit}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-primary-text transition-colors hover:bg-gray-50"
                  >
                    Continuar editando
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmDiscardExit}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-secondary-text transition-colors hover:bg-gray-50"
                  >
                    Sair sem salvar
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleSaveAndCloseFromConfirm}
                  className="w-full rounded-lg border border-primary bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
                >
                  Salvar e fechar
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
