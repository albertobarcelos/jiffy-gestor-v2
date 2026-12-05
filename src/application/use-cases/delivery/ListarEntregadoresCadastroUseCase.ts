import { offsetsPaginasEntregadoresCadastro } from '@/src/application/entregadores/offsetsPaginasEntregadoresCadastro'
import {
  ENTREGADOR_CADASTRO_LIMITE_PAGINA,
  type EntregadorCadastroResumo,
  type FiltroStatusEntregadorCadastro,
  type ListarEntregadoresCadastroParams,
  type PaginaEntregadoresCadastro,
  type ResultadoListaEntregadoresCadastro,
} from '@/src/application/dto/delivery/EntregadorCadastroDTO'
import type { IEntregadorCadastroGateway } from '@/src/application/ports/IEntregadorCadastroGateway'
import {
  HTTP_CONCORRENCIA_PADRAO,
  mapearComLimite,
} from '@/src/application/shared/executarComLimite'

export { ENTREGADOR_CADASTRO_LIMITE_PAGINA } from '@/src/application/dto/delivery/EntregadorCadastroDTO'

type PaginaPendente = {
  ativo: boolean
  offset: number
}

function paramsPagina(
  q: string | undefined,
  ativo: boolean,
  offset: number
): ListarEntregadoresCadastroParams {
  return {
    limit: ENTREGADOR_CADASTRO_LIMITE_PAGINA,
    offset,
    q: q?.trim() || undefined,
    ativo,
  }
}

function pendenciasDaPagina(
  pagina: PaginaEntregadoresCadastro,
  ativo: boolean
): PaginaPendente[] {
  return offsetsPaginasEntregadoresCadastro({
    hasNext: pagina.hasNext,
    count: pagina.count,
    itemsLength: pagina.items.length,
    limit: pagina.limit,
  }).map(offset => ({ ativo, offset }))
}

/**
 * Lista o cadastro de entregadores.
 * Summary da API não traz `ativo`: filtra por query e, em "Todos", busca ativos e
 * inativos em paralelo. Páginas seguintes no teto de 4.
 */
export class ListarEntregadoresCadastroUseCase {
  constructor(private readonly gateway: IEntregadorCadastroGateway) {}

  async execute(
    token: string,
    input: { q?: string; status: FiltroStatusEntregadorCadastro }
  ): Promise<ResultadoListaEntregadoresCadastro> {
    if (input.status === 'Todos') {
      const [ativos, inativos] = await Promise.all([
        this.gateway.listarPagina(token, paramsPagina(input.q, true, 0)),
        this.gateway.listarPagina(token, paramsPagina(input.q, false, 0)),
      ])
      const resto = await this.buscarPendencias(token, input.q, [
        ...pendenciasDaPagina(ativos, true),
        ...pendenciasDaPagina(inativos, false),
      ])
      return {
        items: [...ativos.items, ...inativos.items, ...resto],
        total: ativos.count + inativos.count,
      }
    }

    const ativo = input.status === 'Ativo'
    const primeira = await this.gateway.listarPagina(token, paramsPagina(input.q, ativo, 0))
    const resto = await this.buscarPendencias(
      token,
      input.q,
      pendenciasDaPagina(primeira, ativo)
    )
    return {
      items: [...primeira.items, ...resto],
      total: primeira.count,
    }
  }

  private async buscarPendencias(
    token: string,
    q: string | undefined,
    pendencias: PaginaPendente[]
  ): Promise<EntregadorCadastroResumo[]> {
    if (pendencias.length === 0) return []
    const paginas = await mapearComLimite(
      pendencias,
      item => this.gateway.listarPagina(token, paramsPagina(q, item.ativo, item.offset)),
      HTTP_CONCORRENCIA_PADRAO
    )
    return paginas.flatMap(pagina => pagina.items)
  }
}
