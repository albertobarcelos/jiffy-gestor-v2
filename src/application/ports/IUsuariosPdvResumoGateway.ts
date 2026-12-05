import type { PaginaUsuariosPdvResumo } from '@/src/application/dto/MesasAbertasDTO'

/** BFF `GET /api/usuarios` — resumo para resolver nome de quem abriu a mesa. */
export interface IUsuariosPdvResumoGateway {
  listarPagina(
    token: string,
    params: { limit: number; offset: number }
  ): Promise<PaginaUsuariosPdvResumo>
}
