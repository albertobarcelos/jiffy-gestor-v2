import { AlterarStatusEntregadorCadastroUseCase } from '@/src/application/use-cases/delivery/AlterarStatusEntregadorCadastroUseCase'
import { ExcluirEntregadorCadastroUseCase } from '@/src/application/use-cases/delivery/ExcluirEntregadorCadastroUseCase'
import { ListarEntregadoresCadastroUseCase } from '@/src/application/use-cases/delivery/ListarEntregadoresCadastroUseCase'
import { entregadorCadastroBffRepository } from '@/src/infrastructure/api/repositories/EntregadorCadastroBffRepository'

export const listarEntregadoresCadastroUseCase = new ListarEntregadoresCadastroUseCase(
  entregadorCadastroBffRepository
)

export const alterarStatusEntregadorCadastroUseCase = new AlterarStatusEntregadorCadastroUseCase(
  entregadorCadastroBffRepository
)

export const excluirEntregadorCadastroUseCase = new ExcluirEntregadorCadastroUseCase(
  entregadorCadastroBffRepository
)
