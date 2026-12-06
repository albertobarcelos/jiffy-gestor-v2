import { cupomTemplateParaImpressoraDestino } from '@/src/application/delivery/cupomTemplateParaImpressoraDestino'
import { mapTicketToPrintDocument } from '@/src/application/delivery/mapTicketToPrintDocument'
import type { MapTicketToGraphicPrintDocument } from '@/src/application/delivery/mapTicketToGraphicPrintDocument'
import { mapTicketToProducaoHibridoDocument } from '@/src/application/delivery/mapTicketToProducaoHibridoDocument'
import {
  avisosProdutoSemImpressora,
  CODES_PRODUTO_SEM_IMPRESSORA,
  mensagemProdutoSemImpressora,
} from '@/src/application/delivery/deliveryProdutoSemImpressoraAvisos'
import { warningRedundanteMapeamentoImpressoraWindows } from '@/src/application/delivery/deliveryTicketWarningUtils'
import { ticketPrintKey } from '@/src/application/delivery/ticketPrintKey'
import type { DesenharCodigoBarrasPedido } from '@/src/application/ports/IDesenharCodigoBarrasPedido'
import type { DesenharSimboloPedidoLinha } from '@/src/application/ports/IDesenharSimboloPedidoLinha'
import type {
  DesenharMolduraIdentidade,
  DesenharPilulaProducao,
} from '@/src/application/ports/IDesenharPilulaProducao'
import type { EnviarCupomPrintJob } from '@/src/application/ports/IEnviarCupomPrintJob'
import type { GerarPrintJobId } from '@/src/application/ports/IGerarPrintJobId'
import { TOAST_CUPOM_NAO_IMPRIMIU_SEM_VINCULO_PC } from '@/src/shared/utils/deliveryImpressoraExpedicao'
import type { VendaGestorTicket, VendaGestorTicketsResponse } from '@/src/shared/types/vendaGestorTickets'
import { erroImpressao, logImpressao, warnImpressao } from '@/src/shared/utils/logImpressaoDelivery'
import type { DeliveryCupomTemplateConfig } from '@/src/shared/types/deliveryCupomTemplate'

const AVISO_TEXTO: Record<string, string> = {
  VENDA_CANCELADA: 'Pedido cancelado — sem tickets para impressão.',
  ESTACAO_IMPRESSAO_NAO_INFORMADA:
    'Estação de impressão não configurada neste terminal.',
  ESTACAO_IMPRESSAO_NAO_ENCONTRADA:
    'Estação de impressão não encontrada para esta empresa.',
  IMPRESSORA_WINDOWS_NAO_MAPEADA:
    'Há impressoras lógicas sem vínculo com uma impressora do Windows nesta estação.',
  IMPRESSORA_EXPEDICAO_NAO_CONFIGURADA:
    'Impressora de expedição não configurada na empresa (considere configurar em parâmetros).',
  PRODUTO_SEM_IMPRESSORA_FALLBACK_EXPEDICAO: mensagemProdutoSemImpressora(null),
  PRODUTO_SEM_IMPRESSORA_SEM_FALLBACK: mensagemProdutoSemImpressora(null),
}

function ticketProducaoEhFallbackSemImpressoraProduto(ticket: VendaGestorTicket): boolean {
  if (ticket.tipoCupom !== 'producao') return false
  const origem = String(ticket.impressora?.origem ?? '')
    .trim()
    .toLowerCase()
  if (!origem) return false
  return origem.includes('fallback') || origem.includes('expedicao') || origem.includes('padr')
}

export function notificarWarningsTickets(
  warnings: VendaGestorTicketsResponse['warnings'],
  onInfo: (mensagem: string) => void,
  options?: {
    ignorarCodes?: string[]
    tickets?: VendaGestorTicket[]
    imprimeProducao?: boolean
    warningsProdutoSemImpressora?: VendaGestorTicketsResponse['warnings']
  }
): void {
  const ignorar = new Set(options?.ignorarCodes ?? [])

  if (options?.imprimeProducao && options.tickets?.length) {
    const fonteProduto = options.warningsProdutoSemImpressora ?? warnings
    for (const mensagem of avisosProdutoSemImpressora(fonteProduto, options.tickets, ignorar)) {
      onInfo(mensagem)
    }
    for (const code of CODES_PRODUTO_SEM_IMPRESSORA) {
      ignorar.add(code)
    }
  }

  for (const w of warnings ?? []) {
    if (warningRedundanteMapeamentoImpressoraWindows(w)) continue
    const key = typeof w === 'string' ? w : w.code
    if (ignorar.has(key)) continue
    const message = typeof w === 'string' ? undefined : w.message
    const detalhe = typeof w === 'string' ? undefined : w.detalhe
    onInfo(message || detalhe || AVISO_TEXTO[key] || key)
  }
}

export type ImprimirTicketsApiGestorDeps = {
  desenharPilula: DesenharPilulaProducao
  desenharMolduraIdentidade?: DesenharMolduraIdentidade
  desenharSeparador?: () => string | null
  desenharCodigoBarras?: DesenharCodigoBarrasPedido
  desenharSimboloPedidoLinha?: DesenharSimboloPedidoLinha
  mapTicketToGraphicPrintDocument: MapTicketToGraphicPrintDocument
  enviarCupom: EnviarCupomPrintJob
  gerarJobId: GerarPrintJobId
  obterVersaoJiffyPrint?: () => Promise<string | null>
}

export type ImprimirTicketsApiGestorParams = {
  response: VendaGestorTicketsResponse
  ticketsAImprimir: VendaGestorTicket[]
  nomeEmpresa?: string
  jobNamePrefix: string
  cupomTemplate?: DeliveryCupomTemplateConfig
  accessToken?: string
  onMensagem?: (mensagem: string) => void
  onErro?: (mensagem: string) => void
  onAviso?: (mensagem: string) => void
  /** Quando o quadro já avisou que o fluxo segue sem papel. */
  omitirAvisoSemVinculoPc?: boolean
}

export type ImprimirTicketsApiGestor = (params: ImprimirTicketsApiGestorParams) => Promise<void>

/**
 * Envia cada ticket ao Jiffy Print. A composição (PNG, jobId, HTTP do agente)
 * fica na infrastructure.
 */
export function criarImprimirTicketsApiGestor(
  deps: ImprimirTicketsApiGestorDeps
): ImprimirTicketsApiGestor {
  return async function imprimirTicketsApiGestor(params: ImprimirTicketsApiGestorParams): Promise<void> {
  const {
    response,
    ticketsAImprimir,
    nomeEmpresa,
    jobNamePrefix,
    cupomTemplate,
    onErro,
    onAviso,
    omitirAvisoSemVinculoPc,
  } = params
  const reimpressao = jobNamePrefix.toLowerCase().includes('reimpress')
  const versaoJiffyPrint = (await deps.obterVersaoJiffyPrint?.())?.trim() || undefined

  logImpressao('imprimirLote.inicio', {
    jobNamePrefix,
    numeroVenda: response.numeroVenda,
    vendaIdResumo: response.vendaId?.slice?.(0, 8),
    ticketsNoLote: ticketsAImprimir.length,
    transporte: 'agent',
    reimpressao,
  })

  let impressos = 0
  let falhas = 0
  let ignoradosSemItens = 0
  let ignoradosFallbackProdutoSemImpressora = 0

  await Promise.all(
    ticketsAImprimir.map(async ticket => {
      if (ticketProducaoEhFallbackSemImpressoraProduto(ticket)) {
        ignoradosFallbackProdutoSemImpressora += 1
        warnImpressao('ticket.producao_fallback_produto_sem_impressora_pulado', {
          tipoCupom: ticket.tipoCupom,
          impressoraId: ticket.impressoraId,
          impressoraOrigem: ticket.impressora?.origem ?? null,
          qItens: ticket.itens?.length ?? 0,
        })
        return
      }

      if (!ticket.itens?.length) {
        ignoradosSemItens += 1
        warnImpressao('ticket.pulado', {
          motivo: 'sem_itens',
          tipoCupom: ticket.tipoCupom,
          impressoraId: ticket.impressoraId,
        })
        return
      }

      const printerName =
        ticket.impressora?.nomeImpressoraWindows?.trim() || ticket.nomeImpressoraWindows?.trim() || ''
      if (!printerName) {
        falhas += 1
        const nomeLogica = ticket.impressoraNome?.trim() || ticket.impressora?.nome?.trim() || 'lógica'
        const mensagem = TOAST_CUPOM_NAO_IMPRIMIU_SEM_VINCULO_PC(nomeLogica)
        warnImpressao('ticket.sem_impressora_fisica', {
          tipoCupom: ticket.tipoCupom,
          impressoraId: ticket.impressoraId,
          impressoraNome: nomeLogica,
          origem: ticket.impressora?.origem ?? null,
        })
        if (!omitirAvisoSemVinculoPc) {
          if (onAviso) {
            onAviso(mensagem)
          } else {
            onErro?.(mensagem)
          }
        }
        return
      }

      const templateDestino = cupomTemplateParaImpressoraDestino(cupomTemplate, printerName)

      let document
      try {
        if (ticket.tipoCupom === 'producao') {
          document = mapTicketToProducaoHibridoDocument(response, ticket, {
            reimpressao,
            versao: versaoJiffyPrint,
            nomeEmpresa,
            mostrarLogoTexto: templateDestino.mostrarLogoTexto,
            simboloPedido: templateDestino.simboloPedido,
            papelMm: templateDestino.larguraMm,
            desenharPilula: deps.desenharPilula,
            desenharMolduraIdentidade: deps.desenharMolduraIdentidade,
            desenharSeparador: deps.desenharSeparador,
            desenharCodigoBarras: deps.desenharCodigoBarras,
            desenharSimboloPedidoLinha: deps.desenharSimboloPedidoLinha,
          })
        } else if (templateDestino.modoPapel === 'grafico') {
          document = await deps.mapTicketToGraphicPrintDocument(response, ticket, {
            nomeEmpresa,
            template: templateDestino,
            desenharMolduraIdentidade: deps.desenharMolduraIdentidade,
          })
        } else {
          document = mapTicketToPrintDocument(response, ticket, {
            nomeEmpresa,
            template: templateDestino,
            desenharPilula: deps.desenharPilula,
            desenharMolduraIdentidade: deps.desenharMolduraIdentidade,
          })
        }
      } catch (error) {
        falhas += 1
        const mensagem =
          error instanceof Error && error.message.trim()
            ? error.message
            : 'Falha ao montar o cupom.'
        warnImpressao('ticket.grafico_falhou', {
          mensagem,
          causa: error instanceof Error ? error.message : String(error),
        })
        onErro?.(mensagem)
        return
      }
      const jobId = deps.gerarJobId({
        vendaId: response.vendaId,
        tipoCupom: ticket.tipoCupom,
        ticketKey: ticketPrintKey(ticket),
        reimpressao,
      })
      const copies = Math.min(20, Math.max(1, Number(ticket.copias) || 1))

      logImpressao('ticket.envio', {
        tipoCupom: ticket.tipoCupom,
        impressoraId: ticket.impressoraId ?? null,
        printerName,
        jobId,
        copiasTicket: copies,
        blocos: document.content.length,
      })

      const r = await deps.enviarCupom({
        jobId,
        printerName,
        copies,
        document,
      })
      if (r.ok) impressos += 1
      if (!r.ok) falhas += 1

      logImpressao('ticket.resultado_print', {
        ok: r.ok,
        duplicate: r.duplicate ?? false,
        mensagemInterna: r.mensagem?.slice?.(0, 200) ?? null,
        copies,
        printerName,
      })

      if (!r.ok) {
        erroImpressao('ticket.print_falhou', { mensagem: r.mensagem ?? null })
        onErro?.(r.mensagem ?? 'Falha ao imprimir o cupom.')
      }
    })
  )

  logImpressao('imprimirLote.fim', {
    numeroVenda: response.numeroVenda,
    impressos,
    falhas,
    ignoradosSemItens,
    ignoradosFallbackProdutoSemImpressora,
  })
  }
}
