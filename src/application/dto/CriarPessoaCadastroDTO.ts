import { z } from 'zod'
import { CriarFornecedorSchema } from '@/src/application/dto/CriarFornecedorDTO'
/** O mesmo núcleo do fornecedor, com papéis opcionais. Sem papéis, a pessoa nasce sem papel. */
export const CriarPessoaCadastroSchema = CriarFornecedorSchema.extend({
  papeis: z.array(z.enum(['CLIENTE', 'FORNECEDOR'])).optional(),
})

export type CriarPessoaCadastroDTO = z.infer<typeof CriarPessoaCadastroSchema>
