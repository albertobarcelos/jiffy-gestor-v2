import { z } from 'zod'

export const AtualizarFornecedorSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório').optional(),
  razaoSocial: z.string().nullable().optional(),
  cpf: z.string().nullable().optional(),
  cnpj: z.string().nullable().optional(),
  telefone: z
    .union([z.string(), z.null()])
    .optional()
    .transform(valor => {
      if (valor === undefined) return undefined
      if (valor === null) return null
      const digitos = valor.replace(/\D/g, '')
      return digitos.length > 0 ? digitos : null
    }),
  email: z.union([z.string().email('Email inválido'), z.literal(''), z.null()]).optional(),
  nomeFantasia: z.string().nullable().optional(),
  indicadorInscricaoEstadual: z.string().optional(),
  inscricaoEstadual: z.string().optional().nullable(),
  ativo: z.boolean().optional(),
  etiquetaIds: z.array(z.string().min(1)).optional(),
  endereco: z
    .object({
      rua: z.string().nullable().optional(),
      numero: z.string().nullable().optional(),
      bairro: z.string().nullable().optional(),
      cidade: z.string().nullable().optional(),
      estado: z.string().nullable().optional(),
      cep: z.string().nullable().optional(),
      complemento: z.string().nullable().optional(),
      codigoCidadeIbge: z.string().nullable().optional(),
      codigoEstadoIbge: z.string().nullable().optional(),
    })
    .optional(),
})

export type AtualizarFornecedorDTO = z.infer<typeof AtualizarFornecedorSchema>
