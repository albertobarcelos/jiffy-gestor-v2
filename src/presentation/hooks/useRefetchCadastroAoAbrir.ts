'use client'

import { useEffect, useRef } from 'react'

/** Evita refetch a cada abre-e-fecha de select/modal durante a edição. */
export const REFETCH_CADASTRO_COOLDOWN_MS = 30_000

/**
 * Cadastro usado em operação (select de entregador, taxa, cliente, produto).
 *
 * O QueryClient global marca dados frescos por 5 min e não refaz ao focar a janela.
 * Ao abrir o painel/select, busca de novo para não esconder item cadastrado em outra aba.
 * Aberturas seguintes dentro do cooldown reaproveitam o que acabou de ser buscado.
 */
export function useRefetchCadastroAoAbrir(
  open: boolean,
  refetch: () => unknown,
  cooldownMs: number = REFETCH_CADASTRO_COOLDOWN_MS
) {
  const ultimoRefetchEm = useRef(0)

  useEffect(() => {
    if (!open) return
    const agora = Date.now()
    if (agora - ultimoRefetchEm.current < cooldownMs) return
    ultimoRefetchEm.current = agora
    void refetch()
  }, [open, refetch, cooldownMs])
}
