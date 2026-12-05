import { PizzaCadastroInvalidoError } from './PizzaCadastroInvalidoError'

export type RascunhoCategoriaPizza = {
  nome: string
  tamanhos: Array<{ nome: string; ativo?: boolean }>
  sabores: Array<{ nome: string; temPreco: boolean }>
  adicionais?: Array<{ complementoId: string; temPreco: boolean }>
}

export function validarRascunhoCategoriaPizza(rascunho: RascunhoCategoriaPizza): void {
  if (!rascunho.nome.trim()) {
    throw new PizzaCadastroInvalidoError('Informe o nome da categoria')
  }

  const tamanhosAtivos = rascunho.tamanhos.filter(tamanho => tamanho.nome.trim() && tamanho.ativo !== false)
  if (tamanhosAtivos.length === 0) {
    throw new PizzaCadastroInvalidoError('Informe ao menos um tamanho ativo')
  }

  for (const sabor of rascunho.sabores) {
    if (!sabor.nome.trim()) continue
    if (!sabor.temPreco) {
      throw new PizzaCadastroInvalidoError(
        `Informe preço em ao menos um tamanho para o sabor "${sabor.nome.trim()}"`
      )
    }
  }

  for (const adicional of rascunho.adicionais ?? []) {
    if (!adicional.complementoId.trim()) continue
    if (!adicional.temPreco) {
      throw new PizzaCadastroInvalidoError(
        'Configure preço em ao menos um tamanho para cada adicional vinculado'
      )
    }
  }
}
