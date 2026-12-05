import type {
  ListarEntregadoresCadastroParams,
  PaginaEntregadoresCadastro,
} from '@/src/application/dto/delivery/EntregadorCadastroDTO'
import { parsePaginaEntregadoresCadastro } from '@/src/application/mappers/EntregadorCadastroNormalizer'
import type { IEntregadorCadastroGateway } from '@/src/application/ports/IEntregadorCadastroGateway'
import {
  excluirEntregadorDelivery,
  listarEntregadoresDeliveryPagina,
  patchEntregadorDelivery,
} from '@/src/infrastructure/api/deliveryConfigApi'
import { requireGestorConfig } from '@/src/infrastructure/api/gestorConfigRequest'

export class EntregadorCadastroBffRepository implements IEntregadorCadastroGateway {
  async listarPagina(
    token: string,
    params: ListarEntregadoresCadastroParams
  ): Promise<PaginaEntregadoresCadastro> {
    return parsePaginaEntregadoresCadastro(
      requireGestorConfig(await listarEntregadoresDeliveryPagina(token, params)),
      params.ativo
    )
  }

  async atualizar(token: string, id: string, input: { ativo: boolean }): Promise<void> {
    requireGestorConfig(await patchEntregadorDelivery(token, id, input))
  }

  async excluir(token: string, id: string): Promise<void> {
    requireGestorConfig(await excluirEntregadorDelivery(token, id))
  }
}

export const entregadorCadastroBffRepository = new EntregadorCadastroBffRepository()
