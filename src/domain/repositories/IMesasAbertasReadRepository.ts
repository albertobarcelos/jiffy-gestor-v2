import type {
  ListarMesasAbertasApiParams,
  MesasAbertasApiPage,
} from '@/src/domain/types/mesasAbertas'

export type { ListarMesasAbertasApiParams, MesasAbertasApiPage }

export interface IMesasAbertasReadRepository {
  listarMesasAbertas(
    params: ListarMesasAbertasApiParams,
    token: string
  ): Promise<MesasAbertasApiPage>
}
