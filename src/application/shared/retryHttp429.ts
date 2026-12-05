export const HTTP_RETRY_429_TENTATIVAS = 3
export const HTTP_RETRY_429_BASE_MS = 250
export const HTTP_RETRY_429_TETO_MS = 2_000

export function ehErro429(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  return (error as { status?: unknown }).status === 429
}

export function atrasoRetry429Ms(tentativaZeroBased: number): number {
  const bruto = HTTP_RETRY_429_BASE_MS * 2 ** Math.max(0, tentativaZeroBased)
  return Math.min(bruto, HTTP_RETRY_429_TETO_MS)
}

/**
 * Repete GET da família dashboard/relatório se o backend responder 429.
 * Não aumenta concorrência: só espera e tenta de novo.
 */
export async function comRetry429<T>(
  tarefa: () => Promise<T>,
  esperar: (ms: number) => Promise<void> = ms => new Promise(resolve => setTimeout(resolve, ms))
): Promise<T> {
  let ultimo: unknown
  for (let tentativa = 0; tentativa < HTTP_RETRY_429_TENTATIVAS; tentativa++) {
    try {
      return await tarefa()
    } catch (error) {
      ultimo = error
      const ultimaTentativa = tentativa === HTTP_RETRY_429_TENTATIVAS - 1
      if (!ehErro429(error) || ultimaTentativa) throw error
      await esperar(atrasoRetry429Ms(tentativa))
    }
  }
  throw ultimo
}
