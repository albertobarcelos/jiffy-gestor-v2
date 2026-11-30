import { z } from 'zod'

/**
 * Contrato de `GET /delivery/disponibilidade/:slug`
 * (`disponibilidadeDeliveryResponseValidator` do backend).
 */

export const SlotDisponibilidadePublicoSchema = z.object({
  inicio: z.string(),
  fim: z.string(),
  label: z.string(),
})

export const DisponibilidadeDeliveryPublicoResponseSchema = z.object({
  timezone: z.string(),
  abertaAgora: z.boolean(),
  permiteImediato: z.boolean(),
  aceitaAgendamento: z.boolean(),
  intervaloSlotMinutos: z.union([z.literal(15), z.literal(30)]),
  leadTimeMinutos: z.number().int().nonnegative(),
  diasAntecedenciaMax: z.number().int().min(1).max(7),
  dataConsultada: z.string(),
  proximaAbertura: z.string().nullable(),
  slots: z.array(SlotDisponibilidadePublicoSchema),
})

export type SlotDisponibilidadePublicoDTO = z.infer<typeof SlotDisponibilidadePublicoSchema>
export type DisponibilidadeDeliveryPublicoDTO = z.infer<
  typeof DisponibilidadeDeliveryPublicoResponseSchema
>

export function parseDisponibilidadeDeliveryPublicoResponse(
  raw: unknown
): DisponibilidadeDeliveryPublicoDTO {
  const parsed = DisponibilidadeDeliveryPublicoResponseSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error('Resposta de disponibilidade inválida. Tente novamente.')
  }
  return parsed.data
}
