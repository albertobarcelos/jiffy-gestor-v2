'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { MdEventAvailable, MdInfoOutline, MdSave } from 'react-icons/md'
import { JiffyLoading } from '@/src/presentation/components/ui/JiffyLoading'
import { JiffyIconSwitch } from '@/src/presentation/components/ui/JiffyIconSwitch'
import { useEmpresaDeliveryMe } from '@/src/presentation/hooks/useEmpresaDeliveryMe'
import {
  useAgendamentoDeliveryConfig,
  useSalvarAgendamentoDeliveryConfig,
} from '@/src/presentation/hooks/useAgendamentoDeliveryConfig'
import { showToast } from '@/src/shared/utils/toast'
import { useGestaoPath } from '@/src/presentation/hooks/useGestaoPath'
import { deliveryHubEtapaPath } from '@/src/shared/constants/configuracoesRoutes'
import type { IntervaloSlotAgendamentoMinutos } from '@/src/application/dto/delivery/AgendamentoDeliveryConfigDTO'

const CARD_CLASS =
  'flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-5'

const DIAS_ANTECEDENCIA_MIN = 1
const DIAS_ANTECEDENCIA_MAX = 7

function clampDiasAntecedencia(valor: number): number {
  if (!Number.isFinite(valor)) return DIAS_ANTECEDENCIA_MIN
  return Math.min(DIAS_ANTECEDENCIA_MAX, Math.max(DIAS_ANTECEDENCIA_MIN, Math.round(valor)))
}

function clampLeadTime(valor: number): number {
  if (!Number.isFinite(valor) || valor < 0) return 0
  return Math.round(valor)
}

function clampMaxPedidosPorSlot(valor: number): number {
  if (!Number.isFinite(valor) || valor < 1) return 1
  return Math.round(valor)
}

export function DeliveryAgendamentoView() {
  const { toGestao } = useGestaoPath()
  const empresaDeliveryQuery = useEmpresaDeliveryMe()
  const configurado = empresaDeliveryQuery.data != null

  const agendamentoQuery = useAgendamentoDeliveryConfig({ enabled: configurado })
  const salvarMutation = useSalvarAgendamentoDeliveryConfig()

  const [aceitaAgendamento, setAceitaAgendamento] = useState(false)
  const [intervaloSlotMinutos, setIntervaloSlotMinutos] =
    useState<IntervaloSlotAgendamentoMinutos>(30)
  const [leadTimeMinutos, setLeadTimeMinutos] = useState(30)
  const [diasAntecedenciaMax, setDiasAntecedenciaMax] = useState(DIAS_ANTECEDENCIA_MIN)
  const [maxPedidosPorSlotTexto, setMaxPedidosPorSlotTexto] = useState('')
  const [formHidratado, setFormHidratado] = useState(false)

  const agendamento = agendamentoQuery.data

  useEffect(() => {
    if (!agendamento || formHidratado) return
    setAceitaAgendamento(agendamento.aceitaAgendamento)
    setIntervaloSlotMinutos(agendamento.intervaloSlotMinutos)
    setLeadTimeMinutos(agendamento.leadTimeMinutos)
    setDiasAntecedenciaMax(agendamento.diasAntecedenciaMax)
    setMaxPedidosPorSlotTexto(
      agendamento.maxPedidosPorSlot != null ? String(agendamento.maxPedidosPorSlot) : ''
    )
    setFormHidratado(true)
  }, [agendamento, formHidratado])

  const handleSalvar = useCallback(async () => {
    const maxPedidosPorSlot =
      maxPedidosPorSlotTexto.trim() === '' ? null : clampMaxPedidosPorSlot(Number(maxPedidosPorSlotTexto))

    try {
      await salvarMutation.mutateAsync({
        aceitaAgendamento,
        intervaloSlotMinutos,
        leadTimeMinutos: clampLeadTime(leadTimeMinutos),
        diasAntecedenciaMax: clampDiasAntecedencia(diasAntecedenciaMax),
        maxPedidosPorSlot,
      })
      showToast.success('Configuração de agendamento salva.')
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Não foi possível salvar o agendamento.'
      showToast.error(msg)
    }
  }, [
    aceitaAgendamento,
    diasAntecedenciaMax,
    intervaloSlotMinutos,
    leadTimeMinutos,
    maxPedidosPorSlotTexto,
    salvarMutation,
  ])

  const salvando = salvarMutation.isPending
  const carregando =
    empresaDeliveryQuery.isPending || (agendamentoQuery.isPending && configurado)

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="mx-auto w-full max-w-[900px] space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
              <MdEventAvailable className="h-6 w-6" aria-hidden />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-primary-text">Agendamento de pedidos</h1>
              <p className="mt-1 text-sm text-secondary-text">
                Permita que o cliente escolha um horário futuro para receber o pedido.
              </p>
            </div>
          </div>
        </div>

        {!configurado ? (
          <section className={CARD_CLASS}>
            <p className="text-sm text-secondary-text">
              Ative o Delivery para configurar o agendamento de pedidos.
            </p>
          </section>
        ) : carregando ? (
          <section className={`${CARD_CLASS} min-h-[200px] items-center justify-center`}>
            <JiffyLoading />
          </section>
        ) : agendamentoQuery.isError ? (
          <section className={`${CARD_CLASS} border-red-200 bg-red-50`}>
            <p className="text-sm text-red-800">{agendamentoQuery.error.message}</p>
            <button
              type="button"
              onClick={() => void agendamentoQuery.refetch()}
              className="mt-3 w-fit rounded-lg bg-secondary px-4 py-2 text-sm font-semibold text-white"
            >
              Tentar novamente
            </button>
          </section>
        ) : (
          <section className={CARD_CLASS}>
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              <li className="flex items-start gap-3 bg-white px-3.5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary-text">
                    Aceitar agendamento de pedidos
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-secondary-text">
                    Com essa opção ativa, o cliente pode escolher entregar/retirar o pedido em um
                    horário futuro, respeitando os turnos cadastrados em Agenda.
                  </p>
                </div>
                <JiffyIconSwitch
                  checked={aceitaAgendamento}
                  onChange={e => setAceitaAgendamento(e.target.checked)}
                  disabled={salvando}
                  size="xs"
                  inputProps={{ 'aria-label': 'Aceitar agendamento de pedidos' }}
                />
              </li>
            </ul>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="agendamento-intervalo-slot"
                  className="text-xs font-semibold text-primary-text"
                >
                  Intervalo entre horários
                </label>
                <p className="mt-0.5 text-[11px] leading-tight text-secondary-text">
                  Distância entre cada horário disponível para agendamento.
                </p>
                <select
                  id="agendamento-intervalo-slot"
                  value={intervaloSlotMinutos}
                  disabled={salvando}
                  onChange={e =>
                    setIntervaloSlotMinutos(
                      Number(e.target.value) as IntervaloSlotAgendamentoMinutos
                    )
                  }
                  className="mt-2 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none transition-colors focus:border-secondary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value={15}>15 minutos</option>
                  <option value={30}>30 minutos</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="agendamento-lead-time"
                  className="text-xs font-semibold text-primary-text"
                >
                  Lead time (minutos)
                </label>
                <p className="mt-0.5 text-[11px] leading-tight text-secondary-text">
                  Antecedência mínima entre agora e o horário mais próximo disponível.
                </p>
                <input
                  id="agendamento-lead-time"
                  type="number"
                  min={0}
                  step={5}
                  value={leadTimeMinutos}
                  disabled={salvando}
                  onChange={e => setLeadTimeMinutos(clampLeadTime(Number(e.target.value)))}
                  className="mt-2 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm tabular-nums outline-none transition-colors focus:border-secondary disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="agendamento-dias-antecedencia"
                  className="text-xs font-semibold text-primary-text"
                >
                  Dias de antecedência máxima
                </label>
                <p className="mt-0.5 text-[11px] leading-tight text-secondary-text">
                  Até quantos dias no futuro o cliente pode agendar (1 a 7 dias).
                </p>
                <input
                  id="agendamento-dias-antecedencia"
                  type="number"
                  min={DIAS_ANTECEDENCIA_MIN}
                  max={DIAS_ANTECEDENCIA_MAX}
                  value={diasAntecedenciaMax}
                  disabled={salvando}
                  onChange={e =>
                    setDiasAntecedenciaMax(clampDiasAntecedencia(Number(e.target.value)))
                  }
                  className="mt-2 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm tabular-nums outline-none transition-colors focus:border-secondary disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="agendamento-max-pedidos-slot"
                  className="text-xs font-semibold text-primary-text"
                >
                  Máximo de pedidos por horário
                </label>
                <p className="mt-0.5 text-[11px] leading-tight text-secondary-text">
                  Deixe em branco para não limitar a quantidade de pedidos por horário.
                </p>
                <input
                  id="agendamento-max-pedidos-slot"
                  type="number"
                  min={1}
                  placeholder="Sem limite"
                  value={maxPedidosPorSlotTexto}
                  disabled={salvando}
                  onChange={e => setMaxPedidosPorSlotTexto(e.target.value)}
                  onBlur={e => {
                    if (e.target.value.trim() === '') return
                    setMaxPedidosPorSlotTexto(String(clampMaxPedidosPorSlot(Number(e.target.value))))
                  }}
                  className="mt-2 h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm tabular-nums outline-none transition-colors focus:border-secondary disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>

              <div>
                <span className="text-xs font-semibold text-primary-text">Fuso horário</span>
                <p className="mt-0.5 text-[11px] leading-tight text-secondary-text">
                  Definido na aba Empresa. Usado para calcular os horários de agendamento.
                </p>
                <div className="mt-2 flex h-9 w-full items-center rounded-lg border border-gray-100 bg-gray-50 px-3 text-sm text-secondary-text">
                  {agendamento?.timezone ?? '—'}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs text-blue-900">
              <MdInfoOutline className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p>
                Os turnos em que a loja atende ficam definidos em{' '}
                <Link
                  href={toGestao(deliveryHubEtapaPath('delivery-agenda'))}
                  className="font-semibold underline underline-offset-2"
                >
                  Agenda
                </Link>
                . O agendamento só libera horários dentro desses turnos.
              </p>
            </div>

            <div className="mt-auto flex justify-end pt-5">
              <button
                type="button"
                onClick={() => void handleSalvar()}
                disabled={salvando}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-secondary px-4 text-xs font-semibold text-white transition-colors hover:bg-secondary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <MdSave className="h-3.5 w-3.5" aria-hidden />
                {salvando ? 'Salvando...' : 'Salvar agendamento'}
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
