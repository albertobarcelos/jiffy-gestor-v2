/** Teto de chamadas simultâneas no cadastro: mesmo volume de HTTP, sem rajada no BFF. */
export const PIZZA_CADASTRO_CONCORRENCIA = 4

export async function mapearComLimite<T, R>(
  itens: readonly T[],
  tarefa: (item: T) => Promise<R>,
  concorrencia = PIZZA_CADASTRO_CONCORRENCIA
): Promise<R[]> {
  if (itens.length === 0) return []

  const resultados = new Array<R>(itens.length)
  let indice = 0
  const workers = Array.from({ length: Math.min(concorrencia, itens.length) }, async () => {
    while (indice < itens.length) {
      const atual = indice
      indice += 1
      resultados[atual] = await tarefa(itens[atual])
    }
  })

  await Promise.all(workers)
  return resultados
}

export async function executarComLimite<T>(
  itens: readonly T[],
  tarefa: (item: T) => Promise<void>,
  concorrencia = PIZZA_CADASTRO_CONCORRENCIA
): Promise<void> {
  await mapearComLimite(itens, tarefa, concorrencia)
}
