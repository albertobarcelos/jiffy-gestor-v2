import type { IVinculoGrupoComplementoProdutoGateway } from '@/src/application/ports/IVinculoGrupoComplementoProdutoGateway'
import { mapearComLimite } from '@/src/application/shared/executarComLimite'
import type { ListarMenusViaBffUseCase } from '@/src/application/use-cases/menus/menuBffUseCases'
import type { PropagarAlteracaoProdutoUseCase } from '@/src/application/use-cases/produtos/PropagarAlteracaoProdutoUseCase'
import {
  ehMenuPrincipal,
  idMenuPrincipalDeLista,
  syncCadastroComMenuPrincipalAtivo,
} from '@/src/domain/policies/produto/syncCadastroComMenuPrincipal'

export type PersistirVinculosGruposComplementoProdutoInput = {
  token: string
  produtoId: string
  gruposComplementosIds: string[]
  menuId?: string | null
  idsAnteriores?: string[]
}

export type PersistirVinculosGruposComplementoProdutoResultado = {
  espelhouCadastro: boolean
}

function idsUnicos(ids: readonly string[]): string[] {
  const visto = new Set<string>()
  const out: string[] = []
  for (const raw of ids) {
    const id = raw.trim()
    if (!id || visto.has(id)) continue
    visto.add(id)
    out.push(id)
  }
  return out
}

export class PersistirVinculosGruposComplementoProdutoUseCase {
  constructor(
    private readonly gateway: IVinculoGrupoComplementoProdutoGateway,
    private readonly listarMenus: Pick<ListarMenusViaBffUseCase, 'execute'>,
    private readonly propagarCadastro: Pick<
      PropagarAlteracaoProdutoUseCase,
      'aplicarAlteracaoProdutoNosDestinos'
    >
  ) {}

  async execute(
    input: PersistirVinculosGruposComplementoProdutoInput
  ): Promise<PersistirVinculosGruposComplementoProdutoResultado> {
    const token = input.token?.trim()
    const produtoId = input.produtoId?.trim()
    if (!token) throw new Error('Token não encontrado. Faça login novamente.')
    if (!produtoId) throw new Error('Produto não encontrado.')

    const ids = idsUnicos(input.gruposComplementosIds)
    const menuId = input.menuId?.trim() || ''

    if (menuId) {
      await this.gateway.atualizarNoMenu({
        token,
        menuId,
        produtoId,
        gruposComplementosIds: ids,
      })
      const espelhouCadastro = await this.espelharCadastroSeMenuPrincipal({
        token,
        menuId,
        produtoId,
        gruposComplementosIds: ids,
      })
      return { espelhouCadastro }
    }

    if (ids.length === 0) {
      await this.removerVinculosDoCadastro(token, produtoId, idsUnicos(input.idsAnteriores ?? []))
      return { espelhouCadastro: false }
    }

    await this.gateway.atualizarNoCadastro({
      token,
      produtoId,
      gruposComplementosIds: ids,
    })
    return { espelhouCadastro: false }
  }

  private async espelharCadastroSeMenuPrincipal(params: {
    token: string
    menuId: string
    produtoId: string
    gruposComplementosIds: string[]
  }): Promise<boolean> {
    if (!syncCadastroComMenuPrincipalAtivo()) return false

    let menus: Array<{ id: string; tipo?: string | null }> = []
    try {
      const pagina = await this.listarMenus.execute({
        token: params.token,
        limit: 100,
        offset: 0,
      })
      menus = pagina.items
    } catch {
      return false
    }

    const principalId = idMenuPrincipalDeLista(menus)
    if (!ehMenuPrincipal(params.menuId, principalId)) return false

    await this.propagarCadastro.aplicarAlteracaoProdutoNosDestinos({
      produtoId: params.produtoId,
      token: params.token,
      snapshot: { gruposComplementosIds: params.gruposComplementosIds },
      aplicarNoCadastroBase: true,
      menuIds: [],
    })
    return true
  }

  private async removerVinculosDoCadastro(
    token: string,
    produtoId: string,
    grupoIds: string[]
  ): Promise<void> {
    if (grupoIds.length === 0) return

    const resultados = await mapearComLimite(grupoIds, async grupoComplementoId => {
      try {
        await this.gateway.removerDoCadastro({ token, produtoId, grupoComplementoId })
        return true
      } catch {
        return false
      }
    })

    if (resultados.some(ok => !ok)) {
      throw new Error('Erro ao remover grupos de complementos')
    }
  }
}
