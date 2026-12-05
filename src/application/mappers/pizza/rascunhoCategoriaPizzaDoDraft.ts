import type { PizzaCategoriaDraft } from '@/src/application/dto/pizza/pizzaDraftTypes'
import type { RascunhoCategoriaPizza } from '@/src/domain/pizza/validarRascunhoCategoriaPizza'
import type { CreateCategoriaPizzaCompletoInput } from '@/src/shared/types/pizza'

function saborTemPreco(precos: Record<string, { enabled: boolean; valor: number }>): boolean {
  return Object.values(precos).some(cfg => cfg.enabled && cfg.valor > 0)
}

function adicionalTemPreco(precos: Record<string, { enabled: boolean; valor: number }>): boolean {
  return Object.values(precos).some(cfg => cfg.enabled)
}

export function rascunhoCategoriaPizzaDoDraft(draft: PizzaCategoriaDraft): RascunhoCategoriaPizza {
  return {
    nome: draft.nome,
    tamanhos: draft.tamanhos.map(tamanho => ({ nome: tamanho.nome, ativo: tamanho.ativo })),
    sabores: draft.sabores.map(sabor => ({
      nome: sabor.nome,
      temPreco: saborTemPreco(sabor.precosPorTamanhoLocalId),
    })),
    adicionais: draft.adicionais.map(adicional => ({
      complementoId: adicional.complementoId,
      temPreco: adicionalTemPreco(adicional.precosPorTamanhoLocalId),
    })),
  }
}

export function rascunhoCategoriaPizzaDoPayload(
  data: CreateCategoriaPizzaCompletoInput
): RascunhoCategoriaPizza {
  return {
    nome: data.nome,
    tamanhos: (data.tamanhos ?? []).map(tamanho => ({
      nome: tamanho.nome,
      ativo: tamanho.ativo ?? true,
    })),
    sabores: (data.sabores ?? []).map(sabor => ({
      nome: sabor.nome,
      temPreco: (sabor.precosTamanho ?? []).some(preco => preco.precoCheio > 0),
    })),
    adicionais: (data.complementos ?? []).map(complemento => ({
      complementoId: complemento.complementoId,
      temPreco: (complemento.precos ?? []).length > 0,
    })),
  }
}
