import type {
  AreaEntregaDTO,
  CreateAreaEntregaInput,
  UpdateAreaEntregaInput,
} from '@/src/application/dto/delivery/CoberturaEntregaDTO'
import { normalizarAreaEntregaResposta } from '@/src/application/mappers/AreaEntregaMapper'
import type { IAreaEntregaGateway } from '@/src/application/ports/IAreaEntregaGateway'
import {
  criarAreaEntregaDelivery,
  patchAreaEntregaDelivery,
} from '@/src/infrastructure/api/deliveryConfigApi'
import { requireGestorConfig } from '@/src/infrastructure/api/gestorConfigRequest'

export class AreaEntregaBffRepository implements IAreaEntregaGateway {
  async criar(token: string, input: CreateAreaEntregaInput): Promise<AreaEntregaDTO> {
    const area = normalizarAreaEntregaResposta(
      requireGestorConfig(await criarAreaEntregaDelivery(token, input))
    )
    if (!area) throw new Error('Resposta inválida ao criar área de entrega')
    return area
  }

  async atualizar(
    token: string,
    id: string,
    input: UpdateAreaEntregaInput
  ): Promise<{ ok: boolean }> {
    const res = await patchAreaEntregaDelivery(token, id, input)
    return { ok: res.ok }
  }
}

export const areaEntregaBffRepository = new AreaEntregaBffRepository()
