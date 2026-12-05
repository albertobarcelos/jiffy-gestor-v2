'use client'

import { useCallback } from 'react'
import { JiffyIconSwitch } from '@/src/presentation/components/ui/JiffyIconSwitch'
import { useEmpresaDeliveryMe } from '@/src/presentation/hooks/useEmpresaDeliveryMe'
import {
  useFuncionamentoDelivery,
  useToggleFuncionamentoManual,
} from '@/src/presentation/hooks/useFuncionamentoDelivery'
import { showToast } from '@/src/shared/utils/toast'
import { LABEL_MOTIVO_DISPONIBILIDADE } from '@/src/shared/utils/funcionamentoDelivery'
import { cn } from '@/src/shared/utils/cn'

type LojaAbertaToggleProps = {
  className?: string
  mostrarRotulo?: boolean
  /** `casco`: só o switch, para a barra superior. */
  variante?: 'caixa' | 'casco'
}

/**
 * Toggle operacional de abrir/fechar a loja (delivery) na tela de pedidos.
 */
export function LojaAbertaToggle({
  className,
  mostrarRotulo = true,
  variante = 'caixa',
}: LojaAbertaToggleProps) {
  const empresaQuery = useEmpresaDeliveryMe()
  const configurada = empresaQuery.data != null
  const funcionamentoQuery = useFuncionamentoDelivery({ enabled: configurada })
  const toggleMutation = useToggleFuncionamentoManual()

  const handleToggle = useCallback(async () => {
    try {
      const result = await toggleMutation.mutateAsync()
      showToast.success(result.aberta ? 'Loja aberta manualmente.' : 'Loja fechada manualmente.')
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Não foi possível alterar o status da loja.'
      showToast.error(msg)
    }
  }, [toggleMutation])

  if (!configurada || funcionamentoQuery.isPending || funcionamentoQuery.isError) {
    return null
  }

  const aberta = funcionamentoQuery.data?.aberta ?? true
  const motivo = funcionamentoQuery.data?.motivo
  const motivoLabel = motivo ? LABEL_MOTIVO_DISPONIBILIDADE[motivo] : undefined
  const title = motivoLabel
    ? `${aberta ? 'Loja aberta' : 'Loja fechada'} — ${motivoLabel}`
    : aberta
      ? 'Loja aberta'
      : 'Loja fechada'

  const rotuloCasco = (
    <span
      className={cn(
        'whitespace-nowrap text-[11px] font-semibold leading-none',
        aberta ? 'text-emerald-700' : 'text-red-600'
      )}
    >
      Loja
    </span>
  )

  return (
    <div
      className={cn(
        'flex items-center',
        variante === 'casco'
          ? 'h-8 gap-1 px-0.5'
          : 'h-8 max-sm:h-10 rounded-lg border border-gray-200 bg-white px-2',
        className
      )}
    >
      <JiffyIconSwitch
        checked={aberta}
        onChange={() => void handleToggle()}
        disabled={toggleMutation.isPending}
        size="xs"
        labelPosition={variante === 'casco' ? 'start' : 'end'}
        label={
          variante === 'casco'
            ? rotuloCasco
            : mostrarRotulo
              ? (
                  <span className="whitespace-nowrap text-xs font-semibold text-primary-text">
                    {toggleMutation.isPending
                      ? 'Alterando...'
                      : aberta
                        ? 'Loja aberta'
                        : 'Loja fechada'}
                  </span>
                )
              : undefined
        }
        inputProps={{
          'aria-label': aberta ? 'Fechar loja agora' : 'Abrir loja agora',
          title,
        }}
      />
    </div>
  )
}
