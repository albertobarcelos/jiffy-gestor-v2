'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Label } from '@/src/presentation/components/ui/label'
import { MdAccessTime } from 'react-icons/md'
import { useEmpresaDeliveryMe } from '@/src/presentation/hooks/useEmpresaDeliveryMe'
import { useDisponibilidadeDeliveryGestor } from '@/src/presentation/hooks/useDisponibilidadeDeliveryGestor'
import type { ModoTempoEntregaDelivery } from '@/src/application/dto/CriarVendaGestorDTO'
import type { SlotDisponibilidadeGestorDTO } from '@/src/application/dto/delivery/DisponibilidadeDeliveryGestorDTO'

type PedidoQuandoDeliveryFieldProps = {
  tipoAtendimento: 'entrega' | 'retirada'
  modoTempo: ModoTempoEntregaDelivery
  slotInicio: string | null
  onChangeModoTempo: (value: ModoTempoEntregaDelivery) => void
  onChangeSlot: (slot: SlotDisponibilidadeGestorDTO | null) => void
}

function civilDateYmd(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`
}

function addDiasYmd(ymd: string, dias: number): string {
  const [y, m, d] = ymd.split('-').map(Number)
  const data = new Date(y, m - 1, d)
  data.setDate(data.getDate() + dias)
  return civilDateYmd(data)
}

function formatDataExibicao(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(new Date(y, m - 1, d))
}

function formatProximaAbertura(iso: string | null): string {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

/** Campo "Quando" do novo pedido delivery (Gestor): Agora vs Agendar, com chips vindos da disponibilidade real da loja. */
export function PedidoQuandoDeliveryField({
  tipoAtendimento,
  modoTempo,
  slotInicio,
  onChangeModoTempo,
  onChangeSlot,
}: PedidoQuandoDeliveryFieldProps) {
  const empresaDeliveryQuery = useEmpresaDeliveryMe()
  const slug = empresaDeliveryQuery.data?.slug?.trim() ?? ''
  const [dataSelecionada, setDataSelecionada] = useState(() => civilDateYmd(new Date()))
  const tipoAnteriorRef = useRef(tipoAtendimento)

  const disponibilidadeQuery = useDisponibilidadeDeliveryGestor(
    { slug, tipoEntrega: tipoAtendimento, data: dataSelecionada },
    Boolean(slug)
  )

  const disponibilidade = disponibilidadeQuery.data
  const loading = disponibilidadeQuery.isLoading || disponibilidadeQuery.isFetching
  const diasMax = disponibilidade?.diasAntecedenciaMax ?? 3
  const permiteImediato = disponibilidade?.permiteImediato ?? true
  const aceitaAgendamento = disponibilidade?.aceitaAgendamento ?? false
  const slots = disponibilidade?.slots ?? []

  const anchorDate = disponibilidade?.dataConsultada ?? dataSelecionada
  const datasOpcoes = useMemo(() => {
    const list: string[] = []
    for (let i = 0; i <= diasMax; i++) list.push(addDiasYmd(anchorDate, i))
    return list
  }, [anchorDate, diasMax])

  // Reset do slot ao trocar entrega/retirada (grades diferentes).
  useEffect(() => {
    if (tipoAnteriorRef.current === tipoAtendimento) return
    tipoAnteriorRef.current = tipoAtendimento
    onChangeSlot(null)
  }, [tipoAtendimento, onChangeSlot])

  if (empresaDeliveryQuery.isLoading) {
    return (
      <div className="rounded-lg border border-primary/15 bg-white p-3">
        <p className="text-sm text-secondary-text">Carregando opções de horário…</p>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-primary/15 bg-white p-3 space-y-3">
      <div className="flex items-center gap-2">
        <MdAccessTime className="h-5 w-5 text-primary" />
        <Label className="text-sm font-semibold text-primary-text">Quando</Label>
      </div>

      {!slug ? (
        <p className="text-sm text-secondary-text">
          Agendamento indisponível: configure o cardápio delivery da loja.
        </p>
      ) : (
        <>
          {disponibilidadeQuery.isError ? (
            <p className="text-sm text-red-600">
              Não foi possível carregar a disponibilidade. Tente novamente.
            </p>
          ) : null}

          {disponibilidade && !permiteImediato ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <p className="font-semibold">Loja fechada no momento</p>
              <p className="mt-0.5 text-xs">
                Pedido imediato indisponível.
                {disponibilidade.proximaAbertura
                  ? ` Próxima abertura: ${formatProximaAbertura(disponibilidade.proximaAbertura)}.`
                  : ''}
              </p>
            </div>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={!permiteImediato}
              onClick={() => {
                onChangeModoTempo('imediato')
                onChangeSlot(null)
              }}
              className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                modoTempo === 'imediato'
                  ? 'border-secondary bg-secondary text-white'
                  : 'border-gray-200 bg-white text-primary-text hover:border-secondary/50'
              }`}
            >
              Agora
              <span
                className={`mt-0.5 block text-xs font-normal ${
                  modoTempo === 'imediato' ? 'text-white/90' : 'text-secondary-text'
                }`}
              >
                {permiteImediato ? 'O mais rápido possível' : 'Indisponível (loja fechada)'}
              </span>
            </button>
            <button
              type="button"
              disabled={!aceitaAgendamento}
              onClick={() => onChangeModoTempo('agendado')}
              className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                modoTempo === 'agendado'
                  ? 'border-secondary bg-secondary text-white'
                  : 'border-gray-200 bg-white text-primary-text hover:border-secondary/50'
              }`}
            >
              Agendar
              <span
                className={`mt-0.5 block text-xs font-normal ${
                  modoTempo === 'agendado' ? 'text-white/90' : 'text-secondary-text'
                }`}
              >
                {aceitaAgendamento ? 'Escolher data e horário' : 'Agendamento desabilitado'}
              </span>
            </button>
          </div>

          {modoTempo === 'agendado' && aceitaAgendamento ? (
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-secondary-text">
                  Data
                </p>
                <div className="flex flex-wrap gap-2">
                  {datasOpcoes.map(dataOpcao => {
                    const ativo = dataOpcao === dataSelecionada
                    return (
                      <button
                        key={dataOpcao}
                        type="button"
                        onClick={() => {
                          setDataSelecionada(dataOpcao)
                          onChangeSlot(null)
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                          ativo
                            ? 'bg-secondary text-white'
                            : 'border border-gray-200 bg-gray-50 text-primary-text hover:border-secondary/40'
                        }`}
                      >
                        {formatDataExibicao(dataOpcao)}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-secondary-text">
                  Horários
                </p>
                {loading ? <p className="text-sm text-secondary-text">Atualizando…</p> : null}
                {!loading && slots.length === 0 ? (
                  <p className="text-sm text-secondary-text">
                    Nenhum horário disponível neste dia. Escolha outra data.
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {slots.map(slot => {
                    const ativo = slot.inicio === slotInicio
                    return (
                      <button
                        key={slot.inicio}
                        type="button"
                        onClick={() => onChangeSlot(slot)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          ativo
                            ? 'bg-secondary text-white'
                            : 'border border-gray-200 bg-gray-50 text-primary-text hover:border-secondary/40'
                        }`}
                      >
                        {slot.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}
