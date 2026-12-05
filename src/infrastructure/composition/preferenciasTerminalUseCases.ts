import { ObterPreferenciasTerminalUseCase } from '@/src/application/use-cases/terminais/ObterPreferenciasTerminalUseCase'
import { SalvarPreferenciasTerminalUseCase } from '@/src/application/use-cases/terminais/SalvarPreferenciasTerminalUseCase'
import { preferenciasTerminalBffRepository } from '@/src/infrastructure/api/repositories/PreferenciasTerminalBffRepository'

export const salvarPreferenciasTerminalUseCase = new SalvarPreferenciasTerminalUseCase(
  preferenciasTerminalBffRepository
)

export const obterPreferenciasTerminalUseCase = new ObterPreferenciasTerminalUseCase(
  preferenciasTerminalBffRepository
)
