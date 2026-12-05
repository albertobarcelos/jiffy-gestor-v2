'use client'

import CircularProgress from '@mui/material/CircularProgress'
import { MdPrint } from 'react-icons/md'
import { useCascoFredyAndroid } from '@/src/presentation/gestor-pedidos/kiosk/useCascoFredyAndroid'
import { useNovoPedidoCompacto } from '../../hooks/useNovoPedidoCompacto'
import { usePedidoDetalhesReimpressao } from '../../hooks/usePedidoDetalhesReimpressao'

/** APK e tela estreita: no título, fora da zona que o WebView corta embaixo. */
export function PedidoDetalhesReimprimirCabecalho() {
  const cascoAndroid = useCascoFredyAndroid()
  const compacto = useNovoPedidoCompacto()
  const { mostrar, reimprimindo, reimprimir } = usePedidoDetalhesReimpressao()
  if ((!cascoAndroid && !compacto) || !mostrar) return null

  return (
    <button
      type="button"
      disabled={reimprimindo}
      onClick={() => void reimprimir()}
      title={reimprimindo ? 'Reimprimindo…' : 'Reimprimir cupom'}
      aria-label={reimprimindo ? 'Reimprimindo cupom' : 'Reimprimir'}
      aria-busy={reimprimindo || undefined}
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-70"
    >
      {reimprimindo ? (
        <CircularProgress size={16} sx={{ color: 'inherit' }} aria-hidden />
      ) : (
        <MdPrint className="h-5 w-5 shrink-0" aria-hidden />
      )}
      {reimprimindo ? '…' : 'Reimprimir'}
    </button>
  )
}
