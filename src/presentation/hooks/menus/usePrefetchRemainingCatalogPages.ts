'use client'

import { useCallback, useEffect, useRef } from 'react'
import {
  useQueryClient,
  type InfiniteData,
  type QueryKey,
} from '@tanstack/react-query'
import { executarComLimite } from '@/src/application/shared/executarComLimite'
import type { PrioridadeHttp } from '@/src/infrastructure/api/httpRateLimiter'

const PREFETCH_CONCORRENCIA = 2
const PREFETCH_COOLDOWN_ERRO_MS = 10_000

export type CatalogPageLike = {
  count: number
  nextOffset: number | null
}

/** Contexto opcional. Quem ignora o segundo argumento continua válido. */
export type ContextoFetchCatalogo = {
  priority?: PrioridadeHttp
}

export type PrefetchRemainingCatalogPagesParams<TPage extends CatalogPageLike> = {
  /** Query key completa (já com prefixo tenant). */
  queryKey: QueryKey
  data: InfiniteData<TPage> | undefined
  isFetching: boolean
  pageSize: number
  enabled?: boolean
  fetchPage: (offset: number, contexto?: ContextoFetchCatalogo) => Promise<TPage>
}

/**
 * Após a 1ª página, busca o restante com concorrência limitada e injeta no cache.
 * Em erro (ex.: 429), encerra o prefetch daquela chave até ela mudar.
 */
export function usePrefetchRemainingCatalogPages<TPage extends CatalogPageLike>({
  queryKey,
  data,
  isFetching,
  pageSize,
  enabled = true,
  fetchPage,
}: PrefetchRemainingCatalogPagesParams<TPage>): void {
  const queryClient = useQueryClient()
  const inFlightRef = useRef(false)
  const encerradoPorErroRef = useRef<string | null>(null)
  const cooldownAteRef = useRef(0)
  const keySig = JSON.stringify(queryKey)
  const fetchPageRef = useRef(fetchPage)
  fetchPageRef.current = fetchPage

  useEffect(() => {
    inFlightRef.current = false
    encerradoPorErroRef.current = null
    cooldownAteRef.current = 0
  }, [keySig])

  useEffect(() => {
    if (!enabled || isFetching || inFlightRef.current) return
    if (encerradoPorErroRef.current === keySig && Date.now() < cooldownAteRef.current) return
    if (!data?.pages.length) return
    // Só dispara a partir da 1ª página (evita corrida com merges parciais).
    if (data.pages.length > 1) return

    const first = data.pages[0]
    if (!first || first.nextOffset == null) return

    const offsets: number[] = []
    if (first.count > pageSize) {
      for (let offset = pageSize; offset < first.count; offset += pageSize) {
        offsets.push(offset)
      }
    } else {
      offsets.push(first.nextOffset)
    }

    if (offsets.length === 0) return

    inFlightRef.current = true
    let cancelled = false

    void (async () => {
      try {
        const rest = new Array<TPage>(offsets.length)
        await executarComLimite(
          offsets.map((offset, index) => ({ offset, index })),
          async item => {
            rest[item.index] = await fetchPageRef.current(item.offset, { priority: 'low' })
          },
          PREFETCH_CONCORRENCIA
        )
        if (cancelled) return

        queryClient.setQueryData<InfiniteData<TPage>>(queryKey, prev => {
          if (!prev?.pages.length) return prev
          if (prev.pages.length > 1) return prev
          return {
            pages: [prev.pages[0], ...rest],
            pageParams: [prev.pageParams[0], ...offsets],
          }
        })

        const last = rest[rest.length - 1]
        if (last?.nextOffset != null) {
          inFlightRef.current = false
        }
      } catch {
        if (cancelled) return
        // Não solta o inFlight: o effect reexecuta quando isFetching oscila e
        // voltaria a martelar a API. A chave fica encerrada até mudar.
        encerradoPorErroRef.current = keySig
        cooldownAteRef.current = Date.now() + PREFETCH_COOLDOWN_ERRO_MS
      }
    })()

    return () => {
      cancelled = true
    }
  }, [data, enabled, isFetching, keySig, pageSize, queryClient, queryKey])
}

/** Estabiliza `fetchPage` quando as deps mudam (evita reset do prefetch). */
export function useStableFetchPage<T>(
  fetchPage: (offset: number, contexto?: ContextoFetchCatalogo) => Promise<T>
): (offset: number, contexto?: ContextoFetchCatalogo) => Promise<T> {
  const ref = useRef(fetchPage)
  ref.current = fetchPage
  return useCallback(
    (offset: number, contexto?: ContextoFetchCatalogo) => ref.current(offset, contexto),
    []
  )
}
