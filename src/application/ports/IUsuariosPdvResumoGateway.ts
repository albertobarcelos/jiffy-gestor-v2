/** BFF `GET /api/usuarios/{id}` — nome de quem abriu a mesa. */
export interface IUsuariosPdvResumoGateway {
  obter(token: string, usuarioId: string): Promise<unknown>
}
