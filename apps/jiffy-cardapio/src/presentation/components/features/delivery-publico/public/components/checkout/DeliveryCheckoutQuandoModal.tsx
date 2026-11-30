'use client'

import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CalendarClock } from 'lucide-react'
import { useDeliveryBodyScrollLock } from '../../../shared/hooks/useDeliveryBodyScrollLock'
import { useDisponibilidadeDeliveryPublica } from '@/src/presentation/hooks/useDisponibilidadeDeliveryPublica'
import type { DeliveryTipoEntrega } from '../../../shared/stores/deliveryPreferenciaEntregaStore'
import type { SlotDisponibilidadePublicoDTO } from '@/src/application/dto/delivery-publico/DisponibilidadeDeliveryPublicoDTO'

export type SlotEscolhido = {
  slotInicio: string
  slotFim: string
  slotLabel: string
}

type DeliveryCheckoutQuandoModalProps = {
  open: boolean
  slug: string
  tipoEntrega: DeliveryTipoEntrega
  slotSelecionado: SlotEscolhido | null
  onClose: () => void
  onConfirmar: (slot: SlotEscolhido) => void
  /** Permite voltar para "imediato" quando a loja aceita os dois modos. */
  onEscolherImediato?: () => void
}

type DataTab = { value: string; label: string }

function gerarDatasAgendamento(anchorIso: string, diasAntecedenciaMax: number): DataTab[] {
  const base = new Date(`${anchorIso}T00:00:00`)
  if (Number.isNaN(base.getTime())) return [{ value: anchorIso, label: 'Hoje' }]

  const diasSemanaFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })
  const diaMesFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' })

  const tabs: DataTab[] = []
  for (let i = 0; i <= diasAntecedenciaMax; i++) {
    const data = new Date(base)
    data.setDate(base.getDate() + i)
    const value = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(
      data.getDate()
    ).padStart(2, '0')}`
    const diaMes = diaMesFmt.format(data)
    const label =
      i === 0
        ? `Hoje ${diaMes}`
        : i === 1
          ? `Amanhã ${diaMes}`
          : `${diasSemanaFmt.format(data).replace('.', '')} ${diaMes}`
    tabs.push({ value, label })
  }
  return tabs
}

export function DeliveryCheckoutQuandoModal({
  open,
  slug,
  tipoEntrega,
  slotSelecionado,
  onClose,
  onConfirmar,
  onEscolherImediato,
}: DeliveryCheckoutQuandoModalProps) {
  useDeliveryBodyScrollLock(open)

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [slotEscolhidoLocal, setSlotEscolhidoLocal] = useState<SlotDisponibilidadePublicoDTO | null>(
    null
  )

  const query = useDisponibilidadeDeliveryPublica(
    slug,
    { tipoEntrega, data: selectedDate ?? undefined },
    open
  )
  const disponibilidade = query.data

  useEffect(() => {
    if (!open) {
      setSelectedDate(null)
      setSlotEscolhidoLocal(null)
    }
  }, [open])

  useEffect(() => {
    if (!open || !slotSelecionado) return
    setSlotEscolhidoLocal({
      inicio: slotSelecionado.slotInicio,
      fim: slotSelecionado.slotFim,
      label: slotSelecionado.slotLabel,
    })
  }, [open, slotSelecionado])

  const anchorDate = disponibilidade?.dataConsultada ?? null
  const dataTabs = useMemo(() => {
    if (!anchorDate || disponibilidade == null) return []
    // Tabs usam sempre a 1ª resposta recebida como âncora de "hoje" — evita
    // que trocar de data mude a janela de dias exibida.
    return gerarDatasAgendamento(selectedDate ?? anchorDate, disponibilidade.diasAntecedenciaMax)
  }, [anchorDate, disponibilidade, selectedDate])

  if (!open) return null

  const handleConfirmar = () => {
    if (!slotEscolhidoLocal) return
    onConfirmar({
      slotInicio: slotEscolhidoLocal.inicio,
      slotFim: slotEscolhidoLocal.fim,
      slotLabel: slotEscolhidoLocal.label,
    })
  }

  return (
    <div className="delivery-vv-overlay z-[100] flex items-end justify-center overscroll-none sm:items-center sm:px-4 sm:py-6">
      <button
        type="button"
        className="absolute inset-0"
        style={{ backgroundColor: 'var(--delivery-overlay, rgba(0, 0, 0, 0.55))' }}
        aria-label="Fechar"
        onClick={onClose}
      />

      <div
        className="relative flex max-h-[85vh] w-full flex-col rounded-t-2xl shadow-xl sm:max-w-md sm:rounded-2xl"
        style={{ backgroundColor: 'var(--delivery-surface, #ffffff)' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delivery-quando-titulo"
      >
        <div
          className="flex shrink-0 items-center justify-between border-b px-4 py-3"
          style={{ borderColor: 'var(--delivery-border)' }}
        >
          <h2
            id="delivery-quando-titulo"
            className="flex items-center gap-2 text-base font-semibold delivery-text-primary"
          >
            <CalendarClock className="h-5 w-5" style={{ color: 'var(--delivery-primary)' }} aria-hidden />
            Quando?
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-9 w-9 items-center justify-center rounded-full delivery-text-secondary"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {query.isLoading ? (
            <p className="py-8 text-center text-sm delivery-text-secondary">
              Carregando horários disponíveis...
            </p>
          ) : query.isError || !disponibilidade ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <AlertCircle className="h-6 w-6 text-red-500" aria-hidden />
              <p className="text-sm delivery-text-secondary">
                Não foi possível carregar os horários disponíveis. Tente novamente.
              </p>
            </div>
          ) : !disponibilidade.aceitaAgendamento ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <AlertCircle className="h-6 w-6" style={{ color: 'var(--delivery-text-muted)' }} aria-hidden />
              <p className="text-sm delivery-text-secondary">
                Agendamento indisponível para esta loja no momento.
              </p>
            </div>
          ) : (
            <>
              <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Escolher data">
                {dataTabs.map(tab => {
                  const selected = (selectedDate ?? anchorDate) === tab.value
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setSelectedDate(tab.value)
                        setSlotEscolhidoLocal(null)
                      }}
                      className="shrink-0 rounded-full border px-4 py-2 text-sm font-medium capitalize"
                      style={{
                        borderColor: selected ? 'var(--delivery-primary)' : 'var(--delivery-border)',
                        backgroundColor: selected
                          ? 'color-mix(in srgb, var(--delivery-primary) 10%, white)'
                          : 'var(--delivery-surface)',
                        color: selected ? 'var(--delivery-primary)' : 'var(--delivery-text-primary)',
                      }}
                    >
                      {tab.label}
                    </button>
                  )
                })}
              </div>

              <div className="mt-4">
                {disponibilidade.slots.length === 0 ? (
                  <p className="py-6 text-center text-sm delivery-text-secondary">
                    Nenhum horário disponível nesta data. Escolha outro dia.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {disponibilidade.slots.map(slot => {
                      const selected = slotEscolhidoLocal?.inicio === slot.inicio
                      return (
                        <button
                          key={slot.inicio}
                          type="button"
                          onClick={() => setSlotEscolhidoLocal(slot)}
                          className="min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium"
                          style={{
                            borderColor: selected ? 'var(--delivery-primary)' : 'var(--delivery-border)',
                            backgroundColor: selected
                              ? 'color-mix(in srgb, var(--delivery-primary) 10%, white)'
                              : 'var(--delivery-surface)',
                            color: selected ? 'var(--delivery-primary)' : 'var(--delivery-text-primary)',
                          }}
                        >
                          {slot.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div
          className="shrink-0 space-y-2 border-t px-4 py-3"
          style={{
            borderColor: 'var(--delivery-border)',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
        >
          <button
            type="button"
            onClick={handleConfirmar}
            disabled={!slotEscolhidoLocal}
            className="min-h-[48px] w-full rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-50"
            style={{
              backgroundColor: 'var(--delivery-primary-dark)',
              color: 'var(--delivery-btn-text, #ffffff)',
            }}
          >
            Confirmar horário
          </button>
          {disponibilidade?.permiteImediato && onEscolherImediato ? (
            <button
              type="button"
              onClick={onEscolherImediato}
              className="min-h-[44px] w-full rounded-xl border px-4 py-2 text-sm font-semibold delivery-text-primary"
              style={{ borderColor: 'var(--delivery-border)' }}
            >
              Prefiro para agora
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
