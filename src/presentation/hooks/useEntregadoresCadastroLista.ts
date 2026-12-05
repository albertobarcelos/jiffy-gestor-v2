'use client'

import '@/src/presentation/utils/fetchGestorApi'
import { useQueryClient } from '@tanstack/react-query'
import type { FiltroStatusEntregadorCadastro } from '@/src/application/dto/delivery/EntregadorCadastroDTO'
import {
  alterarStatusEntregadorCadastroUseCase,
  excluirEntregadorCadastroUseCase,
  listarEntregadoresCadastroUseCase,
} from '@/src/infrastructure/composition/entregadorCadastroUseCases'
import {
  ENTREGADORES_CADASTRO_QUERY_KEY,
  invalidarQueriesEntregadores,
} from '@/src/presentation/components/features/pedidos/hooks/data/useEntregadoresQuery'
import { useSecureTenantMutation } from '@/src/presentation/hooks/useSecureTenantMutation'
import { useSecureTenantQuery } from '@/src/presentation/hooks/useSecureTenantQuery'
import { useTenantEmpresaId } from '@/src/presentation/hooks/useTenantQueryKey'

export function useEntregadoresCadastroLista(
  q: string,
  status: FiltroStatusEntregadorCadastro
) {
  return useSecureTenantQuery(
    [...ENTREGADORES_CADASTRO_QUERY_KEY, { q, status }],
    ({ token }) => listarEntregadoresCadastroUseCase.execute(token, { q, status }),
    {
      staleTime: 0,
      refetchOnWindowFocus: false,
      retry: 1,
    }
  )
}

export function useAlterarStatusEntregadorCadastro() {
  const queryClient = useQueryClient()
  const empresaId = useTenantEmpresaId()

  return useSecureTenantMutation<void, { id: string; ativo: boolean }>(
    ({ token }, input) => alterarStatusEntregadorCadastroUseCase.execute(token, input),
    {
      onSettled: () => {
        invalidarQueriesEntregadores(queryClient, empresaId)
      },
    }
  )
}

export function useExcluirEntregadorCadastro() {
  const queryClient = useQueryClient()
  const empresaId = useTenantEmpresaId()

  return useSecureTenantMutation<void, string>(
    ({ token }, id) => excluirEntregadorCadastroUseCase.execute(token, id),
    {
      onSettled: () => {
        invalidarQueriesEntregadores(queryClient, empresaId)
      },
    }
  )
}
