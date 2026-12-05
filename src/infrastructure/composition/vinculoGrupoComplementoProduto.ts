import { listarMenusViaBffUseCase } from '@/src/application/use-cases/menus/menuBffUseCases'
import { PersistirVinculosGruposComplementoProdutoUseCase } from '@/src/application/use-cases/produtos/PersistirVinculosGruposComplementoProdutoUseCase'
import { propagarAlteracaoProdutoUseCase } from '@/src/application/use-cases/produtos/PropagarAlteracaoProdutoUseCase'
import { vinculoGrupoComplementoProdutoBff } from '@/src/infrastructure/api/repositories/VinculoGrupoComplementoProdutoBff'

export const persistirVinculosGruposComplementoProdutoUseCase =
  new PersistirVinculosGruposComplementoProdutoUseCase(
    vinculoGrupoComplementoProdutoBff,
    listarMenusViaBffUseCase,
    propagarAlteracaoProdutoUseCase
  )
