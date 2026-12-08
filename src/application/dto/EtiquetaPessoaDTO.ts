import { z } from 'zod'

export const EtiquetaPessoaNomeSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(1, 'O nome da etiqueta é obrigatório')
    .max(80, 'O nome da etiqueta pode ter no máximo 80 caracteres'),
})

export type EtiquetaPessoaNomeDTO = z.infer<typeof EtiquetaPessoaNomeSchema>
