import type { DisponibilidadeDeliveryPublicoDTO } from '@/src/application/dto/delivery-publico/DisponibilidadeDeliveryPublicoDTO'
import type {
  BuscarDisponibilidadeDeliveryPublicoParams,
  IDisponibilidadeDeliveryPublicoPort,
} from '@/src/application/ports/delivery-publico'

/** Busca a disponibilidade de agendamento (slots) da loja pública por slug. */
export class BuscarDisponibilidadeDeliveryPublicoUseCase {
  constructor(private readonly disponibilidadePort: IDisponibilidadeDeliveryPublicoPort) {}

  async execute(
    slug: string,
    params: BuscarDisponibilidadeDeliveryPublicoParams
  ): Promise<DisponibilidadeDeliveryPublicoDTO> {
    const slugNormalizado = slug.trim()
    if (!slugNormalizado) {
      throw new Error('Slug é obrigatório')
    }
    return this.disponibilidadePort.buscarPorSlug(slugNormalizado, params)
  }
}
