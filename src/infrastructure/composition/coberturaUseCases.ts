import { SalvarCoberturaAreasUseCase } from '@/src/application/use-cases/cobertura/SalvarCoberturaAreasUseCase'
import { areaEntregaBffRepository } from '@/src/infrastructure/api/repositories/AreaEntregaBffRepository'

export const salvarCoberturaAreasUseCase = new SalvarCoberturaAreasUseCase(
  areaEntregaBffRepository
)
