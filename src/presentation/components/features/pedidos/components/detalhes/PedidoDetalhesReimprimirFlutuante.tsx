'use client'

import CircularProgress from '@mui/material/CircularProgress'
import { MdPrint } from 'react-icons/md'
import { useCascoFredyAndroid } from '@/src/presentation/gestor-pedidos/kiosk/useCascoFredyAndroid'
import { useNovoPedidoCompacto } from '../../hooks/useNovoPedidoCompacto'
import { usePedidoDetalhesReimpressao } from '../../hooks/usePedidoDetalhesReimpressao'

/** Desktop: flutuante acima do rodapé. No APK o ícone vai no cabeçalho. */
export function PedidoDetalhesReimprimirFlutuante() {
  const cascoAndroid = useCascoFredyAndroid()
  const compacto = useNovoPedidoCompacto()
  const { mostrar, reimprimindo, reimprimir } = usePedidoDetalhesReimpressao()
  if (cascoAndroid || compacto || !mostrar) return null

  return (
    <button
      type="button"
      disabled={reimprimindo}
      onClick={() => void reimprimir()}
      title={reimprimindo ? 'Reimprimindo…' : 'Reimprimir cupom'}
      aria-label={reimprimindo ? 'Reimprimindo cupom' : 'Reimprimir'}
      aria-busy={reimprimindo || undefined}
      className="absolute bottom-full right-3 z-40 mb-3 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-70"
    >
      {reimprimindo ? (
        <CircularProgress size={18} sx={{ color: 'inherit' }} aria-hidden />
      ) : (
        <MdPrint className="h-5 w-5 shrink-0" aria-hidden />
      )}
      {reimprimindo ? 'Reimprimindo…' : 'Reimprimir'}
    </button>
  )
}
