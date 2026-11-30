import type { DisponibilidadeDeliveryPublicoDTO } from '@/src/application/dto/delivery-publico/DisponibilidadeDeliveryPublicoDTO'

export type BuscarDisponibilidadeDeliveryPublicoParams = {
  tipoEntrega: 'entrega' | 'retirada'
  /** `YYYY-MM-DD`. Quando omitido, o backend assume o dia atual (fuso da empresa). */
  data?: string
}

export interface IDisponibilidadeDeliveryPublicoPort {
  buscarPorSlug(
    slug: string,
    params: BuscarDisponibilidadeDeliveryPublicoParams
  ): Promise<DisponibilidadeDeliveryPublicoDTO>
}
