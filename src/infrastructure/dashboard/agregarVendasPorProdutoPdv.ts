import { HTTP_CONCORRENCIA_PADRAO, mapearComLimite } from '@/src/application/shared/executarComLimite'
import { comRetry429 } from '@/src/application/shared/retryHttp429'
import { ApiClient } from '@/src/infrastructure/api/apiClient'
import { obterListaVendasPdvPeriodo } from '@/src/infrastructure/dashboard/dashboardVendasListaPeriodoCache'
import {
  appendIntervaloFinalizacaoVendasPdv,
  lerIntervaloFinalizacaoVendasPdv,
} from '@/src/shared/utils/parametrosDataFinalizacaoVendasPdv'
import { calcularPeriodoNoFusoEmpresa } from '@/src/shared/utils/periodoNoFusoEmpresa'

const MAP_OPCAO_PERIODO: Record<string, string> = {
  hoje: 'Hoje',
  ontem: 'Ontem',
  semana: 'Últimos 7 Dias',
  '30dias': 'Últimos 30 Dias',
  mes: 'Mês Atual',
  '60dias': 'Últimos 60 Dias',
  '90dias': 'Últimos 90 Dias',
}

export type PagamentoVendaDetalhe = {
  id?: string
  valor?: number
  meioPagamentoId?: string
  cancelado?: boolean
  canceladoPorId?: string | null
  dataCancelamento?: string | null
  isTefUsed?: boolean
  isTefConfirmed?: boolean
}

export type VendaDetalheProdutos = {
  id?: string
  valorFinal?: number
  troco?: number
  status?: string
  dataFinalizacao?: string
  dataCancelamento?: string | null
  abertoPorId?: string
  abertoPor?: { id?: string }
  usuarioPdv?: { id?: string }
  pagamentos?: PagamentoVendaDetalhe[]
  produtosLancados?: Array<{
    produtoId?: string | null
    quantidade?: number
    valorFinal?: number
    removido?: boolean
    tipoItem?: string
    nomeProduto?: string
    complementos?: Array<{
      id?: string
      complementoId?: string
      nomeComplemento?: string
      quantidade?: number
      valorUnitario?: number
      grupoComplementoId?: string
      tipoImpactoPreco?: string
      tipoComplemento?: string
    }>
  }>
} | null

export type AgregacaoProduto = {
  quantidade: number
  valorTotal: number
  nome: string
}

export type AgregacaoPorProdutoId = Map<string, AgregacaoProduto>

export type CardapioProdutoMini = {
  nome: string
  grupoId?: string
  nomeGrupo?: string
  valorCardapio?: number
}

/**
 * Monta URLSearchParams com intervalo de finalização (mesma regra do dashboard / top-produtos).
 * Não inclui `status`, `limit` nem `offset`.
 */
export function montarParamsVendasPdvPeriodo(args: {
  requestSearchParams: URLSearchParams
  periodo: string
  timezone: string
}): URLSearchParams {
  const { requestSearchParams, periodo, timezone } = args
  const params = new URLSearchParams()
  const intervaloCustom = lerIntervaloFinalizacaoVendasPdv(requestSearchParams)
  if (intervaloCustom) {
    appendIntervaloFinalizacaoVendasPdv(params, intervaloCustom)
  } else if (periodo !== 'todos') {
    const opcao = MAP_OPCAO_PERIODO[periodo] || 'Hoje'
    const { inicio, fim } = calcularPeriodoNoFusoEmpresa(opcao, timezone)
    if (inicio && fim) {
      appendIntervaloFinalizacaoVendasPdv(params, { inicial: inicio.toISOString(), final: fim.toISOString() })
    }
  }
  return params
}

function nomeDoLancado(p: { nomeProduto?: string }): string {
  const nome = p.nomeProduto?.trim()
  return nome ? nome : 'Produto Desconhecido'
}

function textoOpcional(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined
}

function idDeAtor(raw: unknown): { id: string } | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const id = textoOpcional((raw as { id?: unknown }).id)
  return id ? { id } : undefined
}

function recortarComplemento(raw: unknown): {
  id?: string
  complementoId?: string
  nomeComplemento?: string
  quantidade?: number
  valorUnitario?: number
  grupoComplementoId?: string
  tipoImpactoPreco?: string
  tipoComplemento?: string
} {
  const rec = raw as Record<string, unknown>
  return {
    id: textoOpcional(rec.id),
    complementoId: textoOpcional(rec.complementoId),
    nomeComplemento: textoOpcional(rec.nomeComplemento),
    quantidade: typeof rec.quantidade === 'number' ? rec.quantidade : undefined,
    valorUnitario: typeof rec.valorUnitario === 'number' ? rec.valorUnitario : undefined,
    grupoComplementoId: textoOpcional(rec.grupoComplementoId),
    tipoImpactoPreco: textoOpcional(rec.tipoImpactoPreco),
    tipoComplemento: textoOpcional(rec.tipoComplemento),
  }
}

/**
 * Mantém no dump só o que dashboard e relatório usam — o GET de detalhe vem cheio.
 */
export function recortarDetalheVendaDashboard(raw: unknown): VendaDetalheProdutos {
  if (!raw || typeof raw !== 'object') return null
  const rec = raw as Record<string, unknown>
  const lancadosRaw = Array.isArray(rec.produtosLancados) ? rec.produtosLancados : []
  const pagamentosRaw = Array.isArray(rec.pagamentos) ? rec.pagamentos : []

  return {
    id: textoOpcional(rec.id),
    valorFinal: typeof rec.valorFinal === 'number' && Number.isFinite(rec.valorFinal) ? rec.valorFinal : undefined,
    troco: typeof rec.troco === 'number' && Number.isFinite(rec.troco) ? rec.troco : undefined,
    status: textoOpcional(rec.status),
    dataFinalizacao: textoOpcional(rec.dataFinalizacao),
    dataCancelamento:
      rec.dataCancelamento == null
        ? (rec.dataCancelamento as null | undefined)
        : textoOpcional(rec.dataCancelamento) ?? null,
    abertoPorId: textoOpcional(rec.abertoPorId),
    abertoPor: idDeAtor(rec.abertoPor),
    usuarioPdv: idDeAtor(rec.usuarioPdv),
    pagamentos: pagamentosRaw
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map(pagamento => ({
        id: textoOpcional(pagamento.id),
        valor: typeof pagamento.valor === 'number' ? pagamento.valor : undefined,
        meioPagamentoId: textoOpcional(pagamento.meioPagamentoId),
        cancelado: pagamento.cancelado === true,
        canceladoPorId:
          pagamento.canceladoPorId == null
            ? (pagamento.canceladoPorId as null | undefined)
            : textoOpcional(pagamento.canceladoPorId) ?? null,
        dataCancelamento:
          pagamento.dataCancelamento == null
            ? (pagamento.dataCancelamento as null | undefined)
            : textoOpcional(pagamento.dataCancelamento) ?? null,
        isTefUsed: pagamento.isTefUsed === true,
        isTefConfirmed: pagamento.isTefConfirmed === true,
      })),
    produtosLancados: lancadosRaw
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map(produto => {
        const complementosRaw = Array.isArray(produto.complementos) ? produto.complementos : []
        return {
          produtoId: textoOpcional(produto.produtoId) ?? null,
          quantidade: typeof produto.quantidade === 'number' ? produto.quantidade : undefined,
          valorFinal: typeof produto.valorFinal === 'number' ? produto.valorFinal : undefined,
          removido: produto.removido === true,
          tipoItem: textoOpcional(produto.tipoItem),
          nomeProduto: textoOpcional(produto.nomeProduto),
          complementos: complementosRaw
            .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
            .map(recortarComplemento),
        }
      }),
  }
}

/**
 * Lista todos os IDs de vendas FINALIZADAS no período (paginação interna, cache compartilhado).
 */
export async function listarIdsVendasFinalizadasNoPeriodo(args: {
  apiClient: ApiClient
  headers: Record<string, string>
  paramsComIntervalo: URLSearchParams
  empresaId: string
}): Promise<string[]> {
  const lista = await obterListaVendasPdvPeriodo({
    apiClient: args.apiClient,
    headers: args.headers,
    empresaId: args.empresaId,
    status: 'FINALIZADA',
    inicioIso: args.paramsComIntervalo.get('dataFinalizacaoInicial') ?? '',
    fimIso: args.paramsComIntervalo.get('dataFinalizacaoFinal') ?? '',
  })
  return lista.map(item => item.id)
}

export async function buscarDetalhesVendasComProdutosLancados(args: {
  apiClient: ApiClient
  headers: Record<string, string>
  vendaIds: string[]
  concurrency?: number
}): Promise<VendaDetalheProdutos[]> {
  const { apiClient, headers, vendaIds, concurrency = HTTP_CONCORRENCIA_PADRAO } = args
  if (vendaIds.length === 0) return []

  const detalhes = await mapearComLimite(vendaIds, async vendaId => {
    try {
      const resp = await comRetry429(() =>
        apiClient.request<unknown>(`/api/v1/operacao-pdv/vendas/${vendaId}`, {
          method: 'GET',
          headers,
        })
      )
      return recortarDetalheVendaDashboard(resp.data)
    } catch {
      return null
    }
  }, concurrency)

  return detalhes.filter((item): item is VendaDetalheProdutos => item != null)
}

/** Agrega quantidade e valor por produtoId; ignora itens removidos. Nome vem do lançamento. */
export function agregarProdutosLancadosPorProdutoId(detalhes: VendaDetalheProdutos[]): AgregacaoPorProdutoId {
  const aggregationByProdutoId: AgregacaoPorProdutoId = new Map()

  for (const venda of detalhes) {
    if (!venda?.produtosLancados) continue
    for (const p of venda.produtosLancados) {
      if (!p?.produtoId) continue
      if (p.removido === true) continue
      const existing = aggregationByProdutoId.get(p.produtoId)
      const quantidade = typeof p.quantidade === 'number' ? p.quantidade : 0
      const valorTotal = typeof p.valorFinal === 'number' ? p.valorFinal : 0
      const nome = nomeDoLancado(p)
      if (existing) {
        existing.quantidade += quantidade
        existing.valorTotal += valorTotal
        if (existing.nome === 'Produto Desconhecido' && nome !== 'Produto Desconhecido') {
          existing.nome = nome
        }
      } else {
        aggregationByProdutoId.set(p.produtoId, { quantidade, valorTotal, nome })
      }
    }
  }

  return aggregationByProdutoId
}

/**
 * Soma o `valorFinal` de cada venda (total da comanda no PDV).
 * Usar para totais de **faturamento do período** alinhados ao Top Garçons e ao resumo financeiro,
 * pois a soma dos `valorFinal` das linhas de `produtosLancados` pode ser menor (taxas, taxa de serviço,
 * entrega, acréscimos fora de produto, etc.).
 */
export function somarValorFinalDasVendas(
  detalhes: Array<VendaDetalheProdutos | null | undefined>
): number {
  let total = 0
  for (const venda of detalhes) {
    if (!venda || typeof venda !== 'object') continue
    const o = venda as Record<string, unknown>
    const vf = o.valorFinal
    if (typeof vf === 'number' && Number.isFinite(vf)) {
      total += vf
    } else if (typeof vf === 'string' && vf.trim() !== '') {
      const n = parseFloat(vf)
      if (Number.isFinite(n)) total += n
    }
  }
  return total
}

function parseCardapioMini(data: unknown): CardapioProdutoMini {
  if (!data || typeof data !== 'object') {
    return { nome: 'Produto Desconhecido' }
  }
  const d = data as Record<string, unknown>
  const nomeRaw = d.nome
  const nome =
    typeof nomeRaw === 'string' && nomeRaw.trim() !== '' ? nomeRaw.trim() : 'Produto Desconhecido'
  const grupoId = typeof d.grupoId === 'string' && d.grupoId.trim() !== '' ? d.grupoId : undefined
  const nomeGrupo =
    typeof d.nomeGrupo === 'string' && d.nomeGrupo.trim() !== '' ? d.nomeGrupo.trim() : undefined
  const valorRaw = d.valor
  let valorCardapio: number | undefined
  if (typeof valorRaw === 'number' && Number.isFinite(valorRaw)) {
    valorCardapio = valorRaw
  } else if (valorRaw != null) {
    const n = parseFloat(String(valorRaw))
    if (Number.isFinite(n)) valorCardapio = n
  }
  return { nome, grupoId, nomeGrupo, valorCardapio }
}

/**
 * Busca nome, grupo e preço de cardápio por ID (com cache global no servidor).
 */
export async function buscarCardapioMiniPorProdutoIds(args: {
  apiClient: ApiClient
  headers: Record<string, string>
  produtoIds: string[]
  concurrency?: number
}): Promise<Map<string, CardapioProdutoMini>> {
  const { apiClient, headers, produtoIds, concurrency = HTTP_CONCORRENCIA_PADRAO } = args
  const cache =
    globalThis.__jiffyProdutoCardapioMiniCache ??
    (globalThis.__jiffyProdutoCardapioMiniCache = new Map<string, CardapioProdutoMini>())

  const result = new Map<string, CardapioProdutoMini>()

  const snapshots = await mapearComLimite(produtoIds, async produtoId => {
    const cached = cache.get(produtoId)
    if (cached) return { produtoId, mini: cached }
    try {
      const resp = await comRetry429(() =>
        apiClient.request<unknown>(`/api/v1/cardapio/produtos/${produtoId}`, {
          method: 'GET',
          headers,
        })
      )
      const mini = parseCardapioMini(resp.data)
      cache.set(produtoId, mini)
      return { produtoId, mini }
    } catch {
      const mini: CardapioProdutoMini = { nome: 'Produto Desconhecido' }
      cache.set(produtoId, mini)
      return { produtoId, mini }
    }
  }, concurrency)

  snapshots.forEach(({ produtoId, mini }) => {
    result.set(produtoId, mini)
  })

  return result
}
