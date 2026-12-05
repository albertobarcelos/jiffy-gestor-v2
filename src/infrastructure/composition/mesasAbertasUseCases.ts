import { ListarMesasAbertasUseCase } from '@/src/application/use-cases/vendas/ListarMesasAbertasUseCase'
import { ListarUsuariosPdvResumoUseCase } from '@/src/application/use-cases/vendas/ListarUsuariosPdvResumoUseCase'
import { mesasAbertasHttpRepository } from '@/src/infrastructure/api/repositories/MesasAbertasHttpRepository'

export const listarMesasAbertasUseCase = new ListarMesasAbertasUseCase(
  mesasAbertasHttpRepository
)

export const listarUsuariosPdvResumoUseCase = new ListarUsuariosPdvResumoUseCase(
  mesasAbertasHttpRepository
)
