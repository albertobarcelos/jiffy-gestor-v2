'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactNode, useState } from 'react'
import { TenantQueryCrossTabSync } from '@/src/presentation/cache/TenantQueryCrossTabSync'
import {
  atrasoRetryQueryMs,
  deveRetentarQuery,
} from '@/src/infrastructure/api/httpRateLimiter'

/**
 * Provider do React Query com configurações otimizadas
 * 
 * Configurações:
 * - staleTime: 5 minutos - dados considerados frescos por 5min
 * - gcTime: 10 minutos - cache mantido por 10min após último uso
 * - retry: 1 tentativa; 429 até 3 (1s, 2s, 4s + jitter); 401/403/404 sem retry
 * - refetchOnWindowFocus: false - não refaz requisição ao focar janela
 * - refetchOnReconnect: true - refaz requisição ao reconectar
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Dados são considerados "frescos" por 5 minutos
            // Durante esse tempo, não faz nova requisição mesmo se componente re-renderizar
            staleTime: 1000 * 60 * 5, // 5 minutos

            // Cache é mantido por 10 minutos após último uso
            // Após isso, dados são removidos da memória
            gcTime: 1000 * 60 * 10, // 10 minutos (anteriormente cacheTime)

            // 429 espera e tenta de novo. 401/403/404 não. Os demais erros: 1 retry.
            retry: deveRetentarQuery,
            retryDelay: atrasoRetryQueryMs,

            // Não refaz requisição automaticamente ao focar a janela
            // Melhora performance e reduz requisições desnecessárias
            refetchOnWindowFocus: false,

            // Refaz requisição ao reconectar à internet
            refetchOnReconnect: true,

            // Não refaz requisição ao montar componente se dados estão frescos
            refetchOnMount: false,
          },
          mutations: {
            // Retry automático para mutations: 0 (não tenta novamente)
            retry: 0,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <TenantQueryCrossTabSync />
      {children}
    </QueryClientProvider>
  )
}

