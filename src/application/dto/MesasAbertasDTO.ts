import type {
  MesaAbertaSummary,
  MesaAbertaTipoVenda,
  MesasAbertasMetricas,
  UsuarioPdvResumo,
} from '@/src/domain/types/mesasAbertas'

/** Teto de `GET /operacao-pdv/vendas` (`limit` máximo 100). */
export const MESAS_ABERTAS_LIMITE_PAGINA = 100

export const USUARIOS_PDV_LIMITE_PAGINA = 100
/** Evita loop infinito se `hasNext` vier preso em true. */
export const USUARIOS_PDV_MAX_PAGINAS = 10

export type MesaAbertaSummaryDTO = MesaAbertaSummary
export type MesaAbertaTipoVendaDTO = MesaAbertaTipoVenda
export type MesasAbertasMetricasDTO = MesasAbertasMetricas
export type UsuarioPdvResumoDTO = UsuarioPdvResumo

export type PaginaUsuariosPdvResumo = {
  items: UsuarioPdvResumoDTO[]
  hasNext: boolean
}

export interface ListarMesasAbertasParams {
  token: string
  page: number
  pageSize: number
  apenasSemMovimentacao: boolean
}

export interface ListarMesasAbertasResultDTO {
  items: MesaAbertaSummaryDTO[]
  metricas: MesasAbertasMetricasDTO
  hasNext: boolean
  page: number
}
