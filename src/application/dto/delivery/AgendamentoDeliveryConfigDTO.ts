/** DTOs espelhando o módulo de agendamento de pedidos delivery do backend. */

/** Intervalo entre slots de agendamento aceito pelo backend. */
export type IntervaloSlotAgendamentoMinutos = 15 | 30

export type AgendamentoDeliveryConfigDTO = {
  /** Fuso horário da empresa — somente leitura, resolvido pelo backend. */
  timezone: string
  aceitaAgendamento: boolean
  intervaloSlotMinutos: IntervaloSlotAgendamentoMinutos
  leadTimeMinutos: number
  /** 1 a 7 dias. */
  diasAntecedenciaMax: number
  /** `null` = sem limite de pedidos por slot. */
  maxPedidosPorSlot: number | null
}

export type AtualizarAgendamentoDeliveryConfigRequest = {
  aceitaAgendamento: boolean
  intervaloSlotMinutos: IntervaloSlotAgendamentoMinutos
  leadTimeMinutos: number
  diasAntecedenciaMax: number
  maxPedidosPorSlot: number | null
}
