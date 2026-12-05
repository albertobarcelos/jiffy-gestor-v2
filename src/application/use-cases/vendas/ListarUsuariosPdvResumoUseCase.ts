import {
  USUARIOS_PDV_LIMITE_PAGINA,
  USUARIOS_PDV_MAX_PAGINAS,
  type UsuarioPdvResumoDTO,
} from '@/src/application/dto/MesasAbertasDTO'
import type { IUsuariosPdvResumoGateway } from '@/src/application/ports/IUsuariosPdvResumoGateway'

/** Lista usuários PDV paginado (teto 10 páginas) para o nome de quem abriu a mesa. */
export class ListarUsuariosPdvResumoUseCase {
  constructor(private readonly gateway: IUsuariosPdvResumoGateway) {}

  async execute(token: string): Promise<UsuarioPdvResumoDTO[]> {
    const items: UsuarioPdvResumoDTO[] = []
    for (let pagina = 0; pagina < USUARIOS_PDV_MAX_PAGINAS; pagina += 1) {
      const lote = await this.gateway.listarPagina(token, {
        limit: USUARIOS_PDV_LIMITE_PAGINA,
        offset: pagina * USUARIOS_PDV_LIMITE_PAGINA,
      })
      items.push(...lote.items)
      if (!lote.hasNext) break
    }
    return items
  }
}
