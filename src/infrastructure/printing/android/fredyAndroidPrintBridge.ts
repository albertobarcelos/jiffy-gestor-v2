import { isSunmiInnerPrinterRef } from '@/src/domain/estacao-impressao/sunmiInnerPrinterRef'
import { isTcpPrinterRef } from '@/src/domain/estacao-impressao/tcpPrinterRef'
import type { AgentPrintJobBody } from '@/src/infrastructure/printing/agent/localAgentClient'
import type { PrintDeliveryCupomResult } from '@/src/infrastructure/printing/agent/printJobTypes'
import { erroImpressao, logImpressao } from '@/src/shared/utils/logImpressaoDelivery'

export type FredyAndroidPonte = {
  imprimirJob: (json: string, callbackId: string) => void
  vibrarLeve?: () => void
  tocarSomPedidoNovo?: () => void
  avisarPedidoNovo?: (titulo: string, texto: string) => void
  iniciarAlarmePedidoNovo?: (titulo: string, texto: string) => void
  pararAlarmePedidoNovo?: () => void
}

type JanelaComPonte = Window & {
  FredyAndroid?: FredyAndroidPonte
  __fredyAndroidOnResult?: (callbackId: string, resultadoJson: string) => void
}

const pendentes = new Map<string, (resultado: PrintDeliveryCupomResult) => void>()

const MSG_SEM_PONTE =
  'O Fredy neste aparelho não conseguiu falar com a impressora. Feche e abra o app de novo.'
const MSG_SO_TCP =
  'No Android a impressora precisa ser de rede (IP e porta) ou a impressora do aparelho. Abra Configurações.'
const MSG_TIMEOUT_REDE = 'A impressora de rede não respondeu. Confira o IP e se ela está na mesma Wi-Fi.'
const MSG_TIMEOUT_APARELHO =
  'A impressora do aparelho não respondeu. Confira o papel e tente de novo.'

function janela(): JanelaComPonte | null {
  if (typeof window === 'undefined') return null
  return window as JanelaComPonte
}

export function obterPonteFredyAndroid(): FredyAndroidPonte | null {
  const ponte = janela()?.FredyAndroid
  if (!ponte || typeof ponte.imprimirJob !== 'function') return null
  return ponte
}

export function receberResultadoFredyAndroid(
  callbackId: string,
  resultadoJson: string
): PrintDeliveryCupomResult {
  const parsed = parseResultadoPonte(resultadoJson)
  const done = pendentes.get(callbackId)
  if (done) {
    pendentes.delete(callbackId)
    done(parsed)
  }
  return parsed
}

export function instalarReceptorResultadoFredyAndroid(): void {
  const w = janela()
  if (!w) return
  w.__fredyAndroidOnResult = (callbackId, resultadoJson) => {
    receberResultadoFredyAndroid(callbackId, resultadoJson)
  }
}

export function mensagemImpressaoFredyAndroid(printerName: string): string | null {
  if (isSunmiInnerPrinterRef(printerName) || isTcpPrinterRef(printerName)) return null
  return MSG_SO_TCP
}

export async function enviarPrintJobAoFredyAndroid(
  body: AgentPrintJobBody,
  ponte: FredyAndroidPonte | null = obterPonteFredyAndroid(),
  agora: () => number = Date.now
): Promise<PrintDeliveryCupomResult> {
  const soTcp = mensagemImpressaoFredyAndroid(body.printerName)
  if (soTcp) {
    return { ok: false, mensagem: soTcp }
  }
  if (!ponte || typeof ponte.imprimirJob !== 'function') {
    return { ok: false, mensagem: MSG_SEM_PONTE }
  }

  const callbackId = `job-${body.jobId}-${agora()}`
  logImpressao('printDeliveryCupom.fredy_android_inicio', {
    jobId: body.jobId,
    printerName: body.printerName,
    copies: body.copies,
    blocos: body.document.content.length,
  })

  return new Promise(resolve => {
    const timers: Pick<typeof globalThis, 'setTimeout' | 'clearTimeout'> =
      typeof window !== 'undefined' ? window : globalThis
    const timer = timers.setTimeout(() => {
      if (!pendentes.has(callbackId)) return
      pendentes.delete(callbackId)
      erroImpressao('printDeliveryCupom.fredy_android_timeout', {
        jobId: body.jobId,
        printerName: body.printerName,
      })
      resolve({
        ok: false,
        mensagem: isSunmiInnerPrinterRef(body.printerName) ? MSG_TIMEOUT_APARELHO : MSG_TIMEOUT_REDE,
      })
    }, 45_000)

    pendentes.set(callbackId, resultado => {
      timers.clearTimeout(timer)
      if (!resultado.ok) {
        erroImpressao('printDeliveryCupom.fredy_android_erro', {
          jobId: body.jobId,
          printerName: body.printerName,
          mensagem: resultado.mensagem,
        })
      } else {
        logImpressao('printDeliveryCupom.fredy_android_sucesso', {
          jobId: body.jobId,
          printerName: body.printerName,
          duplicate: Boolean(resultado.duplicate),
        })
      }
      resolve(resultado)
    })

    try {
      ponte.imprimirJob(JSON.stringify(body), callbackId)
    } catch (error) {
      timers.clearTimeout(timer)
      pendentes.delete(callbackId)
      erroImpressao(
        'printDeliveryCupom.fredy_android_excecao',
        { jobId: body.jobId, printerName: body.printerName },
        error
      )
      resolve({ ok: false, mensagem: MSG_SEM_PONTE })
    }
  })
}

function parseResultadoPonte(resultadoJson: string): PrintDeliveryCupomResult {
  try {
    const raw = JSON.parse(resultadoJson) as {
      ok?: unknown
      duplicate?: unknown
      mensagem?: unknown
    }
    const ok = raw.ok === true
    const mensagem = typeof raw.mensagem === 'string' && raw.mensagem.trim() ? raw.mensagem.trim() : undefined
    return {
      ok,
      duplicate: raw.duplicate === true,
      mensagem: ok ? undefined : mensagem || MSG_SEM_PONTE,
    }
  } catch {
    return { ok: false, mensagem: MSG_SEM_PONTE }
  }
}
