import { z } from 'zod'

const telefoneOpcional = z
  .string()
  .optional()
  .transform(valor => {
    if (valor == null || valor === '') return undefined
    const digitos = valor.replace(/\D/g, '')
    return digitos.length > 0 ? digitos : undefined
  })

const enderecoSchema = z
  .object({
    rua: z.string().optional(),
    numero: z.string().optional(),
    bairro: z.string().optional(),
    cidade: z.string().optional(),
    estado: z.string().optional(),
    cep: z.string().optional(),
    complemento: z.string().optional(),
  })
  .optional()

/** Criar fornecedor não envia papéis: a rota dedicada já implica FORNECEDOR. */
export const CriarFornecedorSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  razaoSocial: z.string().optional(),
  cpf: z.string().optional(),
  cnpj: z.string().optional(),
  telefone: telefoneOpcional,
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  nomeFantasia: z.string().optional(),
  indicadorInscricaoEstadual: z.string().optional(),
  inscricaoEstadual: z.string().optional(),
  ativo: z.boolean().optional().default(true),
  etiquetaIds: z.array(z.string().min(1)).optional(),
  endereco: enderecoSchema,
})

export type CriarFornecedorDTO = z.infer<typeof CriarFornecedorSchema>
