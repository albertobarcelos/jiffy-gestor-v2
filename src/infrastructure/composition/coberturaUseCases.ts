import { SalvarAreasCoberturaUseCase } from '@/src/application/use-cases/cobertura/SalvarAreasCoberturaUseCase'
import { areaEntregaBffRepository } from '@/src/infrastructure/api/repositories/AreaEntregaBffRepository'

export const salvarAreasCoberturaUseCase = new SalvarAreasCoberturaUseCase(
  areaEntregaBffRepository
)
