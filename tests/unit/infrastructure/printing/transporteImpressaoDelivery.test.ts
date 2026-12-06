import { describe, expect, it } from 'vitest'
import { transporteImpressaoDelivery } from '@/src/application/impressao/transporteImpressaoDelivery'
import {
  enviarPrintJobAoFredyAndroid,
  mensagemImpressaoFredyAndroid,
  receberResultadoFredyAndroid,
} from '@/src/infrastructure/printing/android/fredyAndroidPrintBridge'
import { PRINT_JOB_SCHEMA_VERSION } from '@/src/infrastructure/printing/agent/printJobTypes'
import type { AgentPrintJobBody } from '@/src/infrastructure/printing/agent/localAgentClient'

const jobTcp: AgentPrintJobBody = {
  schemaVersion: PRINT_JOB_SCHEMA_VERSION,
  jobId: 'venda-1',
  printerName: 'tcp://192.168.0.10:9100',
  source: 'WEB',
  createdAt: '2026-11-26T20:00:00.000Z',
  copies: 1,
  document: { type: 'ORDER', content: [{ type: 'text', text: 'OK' }] },
}

describe('transporteImpressaoDelivery', () => {
  it('no APK Kotlin não usa o Jiffy Print local', () => {
    expect(transporteImpressaoDelivery(true)).toBe('fredy-android')
    expect(transporteImpressaoDelivery(false)).toBe('agente-local')
  })
})

describe('fredyAndroidPrintBridge', () => {
  it('recusa impressora que não é TCP nem InnerPrinter', () => {
    expect(mensagemImpressaoFredyAndroid('EPSON TM-T20')).toMatch(/rede|aparelho/i)
    expect(mensagemImpressaoFredyAndroid('tcp://10.0.0.8:9100')).toBeNull()
    expect(mensagemImpressaoFredyAndroid('tcp://10.0.0.8:9101')).toBeNull()
    expect(mensagemImpressaoFredyAndroid('sunmi://inner')).toBeNull()
  })

  it('entrega o PrintJob à ponte nativa e devolve o resultado', async () => {
    const ponte = {
      imprimirJob: (json: string, callbackId: string) => {
        const body = JSON.parse(json) as AgentPrintJobBody
        expect(body.jobId).toBe('venda-1')
        expect(body.printerName).toBe('tcp://192.168.0.10:9100')
        receberResultadoFredyAndroid(callbackId, JSON.stringify({ ok: true, duplicate: false }))
      },
    }

    const resultado = await enviarPrintJobAoFredyAndroid(jobTcp, ponte, () => 1)
    expect(resultado).toEqual({ ok: true, duplicate: false, mensagem: undefined })
  })

  it('entrega job da InnerPrinter Sunmi à ponte nativa', async () => {
    const ponte = {
      imprimirJob: (json: string, callbackId: string) => {
        const body = JSON.parse(json) as AgentPrintJobBody
        expect(body.printerName).toBe('sunmi://inner')
        receberResultadoFredyAndroid(callbackId, JSON.stringify({ ok: true, duplicate: false }))
      },
    }
    const resultado = await enviarPrintJobAoFredyAndroid(
      { ...jobTcp, printerName: 'sunmi://inner' },
      ponte,
      () => 1
    )
    expect(resultado.ok).toBe(true)
  })

  it('falha se a ponte não existir', async () => {
    const resultado = await enviarPrintJobAoFredyAndroid(
      jobTcp,
      undefined as unknown as { imprimirJob: (json: string, callbackId: string) => void }
    )
    expect(resultado.ok).toBe(false)
    expect(resultado.mensagem).toMatch(/aparelho/i)
  })
})
