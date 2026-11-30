/** Espelha a resposta pública de `GET /delivery/disponibilidade/:slug`, consumida autenticada pelo Gestor. */

export type TipoEntregaDisponibilidadeGestor = 'entrega' | 'retirada'
export type ModoTempoDisponibilidadeGestor = 'imediato' | 'agendado'

export type SlotDisponibilidadeGestorDTO = {
  /** ISO. */
  inicio: string
  /** ISO. */
  fim: string
  /** Ex.: "18:30 – 19:00". */
  label: string
}

export type DisponibilidadeDeliveryGestorDTO = {
  timezone: string
  abertaAgora: boolean
  permiteImediato: boolean
  aceitaAgendamento: boolean
  intervaloSlotMinutos: number
  leadTimeMinutos: number
  diasAntecedenciaMax: number
  /** YYYY-MM-DD — data efetivamente consultada (âncora para as abas de data). */
  dataConsultada: string
  /** ISO — presente quando `abertaAgora` é `false` e há próxima abertura conhecida. */
  proximaAbertura: string | null
  slots: SlotDisponibilidadeGestorDTO[]
}
