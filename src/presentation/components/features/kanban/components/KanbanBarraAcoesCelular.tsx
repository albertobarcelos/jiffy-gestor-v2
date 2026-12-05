'use client'

import { MdAdd, MdSettings } from 'react-icons/md'
import { TbCashRegister } from 'react-icons/tb'
import { KANBAN_BUTTON_COLOR, KANBAN_RAIO_CHIP_CLASS } from './kanbanToolbarTheme'

export function KanbanBarraAcoesCelular({
  isModoDelivery,
  caixaAberta,
  onAbrirNovoPedido,
  onAbrirCaixaEstacao,
  onAbrirConfiguracoes,
}: {
  isModoDelivery: boolean
  caixaAberta?: boolean | null
  onAbrirNovoPedido: () => void
  onAbrirCaixaEstacao: () => void
  onAbrirConfiguracoes: () => void
}) {
  const corCaixa =
    caixaAberta === true ? 'text-green-600' : caixaAberta === false ? 'text-red-500' : 'text-gray-600'

  return (
    <nav
      className="shrink-0 border-t border-gray-200 bg-white pb-[max(0.4rem,env(safe-area-inset-bottom,0px))] pt-1.5"
      aria-label="Ações do quadro"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-end px-2">
        <button
          type="button"
          onClick={onAbrirCaixaEstacao}
          className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium text-gray-600"
          aria-label="Abrir meu caixa"
        >
          <TbCashRegister className={`h-6 w-6 ${corCaixa}`} aria-hidden />
          Caixa
        </button>

        <button
          type="button"
          onClick={onAbrirNovoPedido}
          className={`-mt-5 flex h-14 min-w-[10.5rem] items-center justify-center gap-1.5 ${KANBAN_RAIO_CHIP_CLASS} px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(83,12,163,0.35)]`}
          style={{ backgroundColor: KANBAN_BUTTON_COLOR }}
        >
          <MdAdd className="h-6 w-6" aria-hidden />
          Novo Pedido
        </button>

        <button
          type="button"
          onClick={onAbrirConfiguracoes}
          className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium text-gray-600"
          aria-label={
            isModoDelivery
              ? 'Abrir configurações do delivery'
              : 'Abrir configurações do balcão'
          }
        >
          <MdSettings className="h-6 w-6" aria-hidden />
          Ajustes
        </button>
      </div>
    </nav>
  )
}
