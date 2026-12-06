import { erroImpressao, logImpressao } from '@/src/shared/utils/logImpressaoDelivery'
import type {
  CreatePrintJobRequest,
  PrintDeliveryCupomResult,
} from '@/src/infrastructure/printing/agent/printJobTypes'
import {
  buildAgentPrintJob,
  mensagemJiffyPrintIndisponivel,
  printAgentBaseUrl,
} from '@/src/infrastructure/printing/agent/localAgentClient'
import { transporteImpressaoDelivery } from '@/src/application/impressao/transporteImpressaoDelivery'
import { estaNoFredyAndroid } from '@/src/infrastructure/printing/android/detectarCascoFredyNoCliente'
import {
  enviarPrintJobAoFredyAndroid,
  instalarReceptorResultadoFredyAndroid,
  obterPonteFredyAndroid,
} from '@/src/infrastructure/printing/android/fredyAndroidPrintBridge'

export type PrintDeliveryCupomInput = CreatePrintJobRequest
export type { PrintDeliveryCupomResult }

function extrairMensagemErro(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback
  const error = (payload as { error?: unknown }).error
  if (typeof error === 'object' && error && 'userMessage' in error) {
    const userMessage = (error as { userMessage?: unknown }).userMessage
    if (typeof userMessage === 'string' && userMessage.trim()) return userMessage.trim()
  }
  if (typeof error === 'string' && error.trim()) return error.trim()
  const message = (payload as { message?: unknown }).message
  if (typeof message === 'string' && message.trim()) return message.trim()
  return fallback
}

function mensagemFalhaRede(): string {
  return mensagemJiffyPrintIndisponivel()
}

/**
 * Windows/Chrome: POST no Jiffy Print (`127.0.0.1:38471`).
 * Fredy Android: ponte Kotlin → TCP (`tcp://IP:porta`) ou InnerPrinter Sunmi (`sunmi://inner`).
 */
export async function printDeliveryCupom(
  input: PrintDeliveryCupomInput,
  opcoes?: { cascoAndroid?: boolean }
): Promise<PrintDeliveryCupomResult> {
  const copies = Math.min(20, Math.max(1, input.copies ?? 1))
  const jobId = input.jobId.trim()
  const printerName = input.printerName.trim()
  const agentUrl = printAgentBaseUrl()

  if (typeof window === 'undefined') {
    return { ok: false, mensagem: 'Impressão só no navegador.' }
  }
  if (!jobId || !printerName || !input.document?.content?.length) {
    return { ok: false, mensagem: 'Pedido de impressão incompleto (jobId, impressora física ou documento).' }
  }

  const body = buildAgentPrintJob({ ...input, copies, printerName })

  const cascoAndroid = opcoes?.cascoAndroid ?? estaNoFredyAndroid()
  if (transporteImpressaoDelivery(cascoAndroid) === 'fredy-android') {
    instalarReceptorResultadoFredyAndroid()
    const ponte = obterPonteFredyAndroid()
    if (!ponte) {
      return {
        ok: false,
        mensagem:
          'O Fredy neste aparelho não conseguiu falar com a impressora. Feche e abra o app de novo.',
      }
    }
    return enviarPrintJobAoFredyAndroid(body, ponte)
  }

  logImpressao('printDeliveryCupom.agent_local_inicio', {
    jobId,
    printerName,
    copies,
    agentUrl,
    blocos: input.document.content.length,
  })

  try {
    const response = await fetch(`${agentUrl}/v1/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })

    const payload = (await response.json().catch(() => null)) as
      | {
          error?: string | { userMessage?: string }
          message?: string
          duplicate?: boolean
          status?: string
          result?: string
        }
      | null

    if (!response.ok) {
      const mensagem = extrairMensagemErro(payload, mensagemFalhaRede())
      erroImpressao('printDeliveryCupom.agent_local_http', {
        status: response.status,
        mensagem,
        jobId,
        printerName,
        agentUrl,
      })
      return { ok: false, mensagem }
    }

    logImpressao('printDeliveryCupom.agent_local_sucesso', {
      jobId,
      printerName,
      duplicate: Boolean(payload?.duplicate),
      status: payload?.status ?? null,
      result: payload?.result ?? null,
    })
    return {
      ok: true,
      duplicate: Boolean(payload?.duplicate),
    }
  } catch (error) {
    const mensagem = mensagemFalhaRede()
    erroImpressao(
      'printDeliveryCupom.agent_local_excecao',
      { mensagem, jobId, printerName, agentUrl },
      error
    )
    return { ok: false, mensagem }
  }
}
