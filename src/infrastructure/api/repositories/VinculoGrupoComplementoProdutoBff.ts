import type { IVinculoGrupoComplementoProdutoGateway } from '@/src/application/ports/IVinculoGrupoComplementoProdutoGateway'
import { fetchBffDelete, fetchBffVoid } from '@/src/infrastructure/api/bffClient'
import { menuBffRepository } from '@/src/infrastructure/api/repositories/MenuBffRepository'
import { sanitizarPatchMenuProduto } from '@/src/shared/utils/menuProdutoPermissoes'

export class VinculoGrupoComplementoProdutoBff implements IVinculoGrupoComplementoProdutoGateway {
  async atualizarNoMenu(input: {
    token: string
    menuId: string
    produtoId: string
    gruposComplementosIds: string[]
  }): Promise<void> {
    await menuBffRepository.atualizarProduto(
      input.token,
      input.menuId,
      input.produtoId,
      sanitizarPatchMenuProduto({ gruposComplementosIds: input.gruposComplementosIds })
    )
  }

  async atualizarNoCadastro(input: {
    token: string
    produtoId: string
    gruposComplementosIds: string[]
  }): Promise<void> {
    await fetchBffVoid(`/api/produtos/${encodeURIComponent(input.produtoId)}`, input.token, {
      method: 'PATCH',
      body: JSON.stringify({ gruposComplementosIds: input.gruposComplementosIds }),
    })
  }

  async removerDoCadastro(input: {
    token: string
    produtoId: string
    grupoComplementoId: string
  }): Promise<void> {
    await fetchBffDelete(
      `/api/produtos/${encodeURIComponent(input.produtoId)}/grupos-complementos/${encodeURIComponent(input.grupoComplementoId)}`,
      input.token
    )
  }
}

export const vinculoGrupoComplementoProdutoBff = new VinculoGrupoComplementoProdutoBff()
