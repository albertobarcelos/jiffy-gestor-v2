import { ListarMesasAbertasUseCase } from '@/src/application/use-cases/vendas/ListarMesasAbertasUseCase'
import { ResolverNomesUsuariosPdvUseCase } from '@/src/application/use-cases/vendas/ResolverNomesUsuariosPdvUseCase'
import { mesasAbertasHttpRepository } from '@/src/infrastructure/api/repositories/MesasAbertasHttpRepository'

export const listarMesasAbertasUseCase = new ListarMesasAbertasUseCase(
  mesasAbertasHttpRepository
)

export const resolverNomesUsuariosPdvUseCase = new ResolverNomesUsuariosPdvUseCase(
  mesasAbertasHttpRepository
)
