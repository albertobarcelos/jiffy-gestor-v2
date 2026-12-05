import { mapUsuarioPdvResumo } from '@/src/application/mappers/MesasAbertasMapper'
import type { IUsuariosPdvResumoGateway } from '@/src/application/ports/IUsuariosPdvResumoGateway'
import { mapearComLimite } from '@/src/application/shared/executarComLimite'

/** Resolve nomes só dos IDs pedidos (`GET /api/usuarios/{id}`), teto 4 em voo. */
export class ResolverNomesUsuariosPdvUseCase {
  constructor(private readonly gateway: IUsuariosPdvResumoGateway) {}

  async execute(token: string, usuarioIds: readonly string[]): Promise<Record<string, string>> {
    const unicos = [
      ...new Set(usuarioIds.map(id => id.trim()).filter(id => id.length > 0)),
    ]
    if (unicos.length === 0) return {}

    const pares = await mapearComLimite(unicos, async id => {
      const raw = await this.gateway.obter(token, id)
      const corpo = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
      const resumo = mapUsuarioPdvResumo({ ...corpo, id: corpo.id ?? id })
      return [id, resumo?.nome?.trim() || ''] as const
    })

    const nomes: Record<string, string> = {}
    for (const [id, nome] of pares) {
      if (nome) nomes[id] = nome
    }
    return nomes
  }
}
