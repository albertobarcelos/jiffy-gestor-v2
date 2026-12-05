import type {
  AreaEntregaDTO,
  CreateAreaEntregaInput,
  UpdateAreaEntregaInput,
} from '@/src/application/dto/delivery/CoberturaEntregaDTO'

/**
 * Gateway de áreas de entrega via BFF `/api/delivery/empresas/me/areas-entrega`.
 * Sem POST em lote no backend: cada área é um POST ou PATCH.
 */
export interface IAreaEntregaGateway {
  criar(token: string, input: CreateAreaEntregaInput): Promise<AreaEntregaDTO>
  atualizar(
    token: string,
    id: string,
    input: UpdateAreaEntregaInput
  ): Promise<{ ok: boolean }>
}
