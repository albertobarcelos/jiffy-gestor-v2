/** Contrato de `GET/PUT preferencias/preferencias-terminal` — campos de finalização. */

export const MODOS_IMPRESSAO_FINALIZACAO = ['perguntar', 'imprimir', 'naoImprimir'] as const

export type ModoImpressaoFinalizacao = (typeof MODOS_IMPRESSAO_FINALIZACAO)[number]

/** Valor que o PDV trata como impressão Stone em texto na finalização. */
export const MODO_IMPRESSAO_STONE_TEXTO = 'texto'

export const MODOS_IMPRESSAO_FINALIZACAO_OPCOES: {
  value: ModoImpressaoFinalizacao
  label: string
}[] = [
  { value: 'perguntar', label: 'Perguntar' },
  { value: 'imprimir', label: 'Imprimir' },
  { value: 'naoImprimir', label: 'Não imprimir' },
]

export type PreferenciasFinalizacaoTerminal = {
  modoImpressaoFinalizacao: ModoImpressaoFinalizacao
  finalizaUltimoTef: boolean
  modoImpressaoFechamentoStone: string | null
}

export const DEFAULT_PREFERENCIAS_FINALIZACAO: PreferenciasFinalizacaoTerminal = {
  modoImpressaoFinalizacao: 'perguntar',
  finalizaUltimoTef: false,
  modoImpressaoFechamentoStone: null,
}

/** Body `fields` do PUT — só campos vigentes; deprecados o backend sincroniza. */
export type CamposUpsertPreferenciasTerminal = {
  impressoraFinalizacaoId?: string | null
  destinoConnectCommandId?: string | null
  compartilharMesas?: boolean
  finalizaUltimoTef?: boolean
  modoImpressaoFinalizacao?: ModoImpressaoFinalizacao
  fiscalAtivo?: boolean
  leitorHabilitado?: boolean
  remoteLoggingEnabled?: boolean
  qrCodeDinamico?: boolean
  modoImpressaoFechamentoStone?: string | null
  senhaNumeroMin?: number
  senhaNumeroMax?: number
  senhaProximoNumero?: number
}
