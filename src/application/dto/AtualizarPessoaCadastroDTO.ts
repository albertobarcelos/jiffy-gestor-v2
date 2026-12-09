import { z } from 'zod'
import { AtualizarFornecedorSchema } from '@/src/application/dto/AtualizarFornecedorDTO'

/** Papel não entra no PATCH. O núcleo e etiquetaIds opcionais seguem o cadastro que já existe. */
export const AtualizarPessoaCadastroSchema = AtualizarFornecedorSchema

export type AtualizarPessoaCadastroDTO = z.infer<typeof AtualizarPessoaCadastroSchema>
