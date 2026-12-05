import {
  DEFAULT_PREFERENCIAS_FINALIZACAO,
  MODO_IMPRESSAO_STONE_TEXTO,
  type CamposUpsertPreferenciasTerminal,
  type ModoImpressaoFinalizacao,
  type PreferenciasFinalizacaoTerminal,
} from '@/src/application/dto/terminais/PreferenciasFinalizacaoTerminalDTO'

export function isModoImpressaoFinalizacao(valor: unknown): valor is ModoImpressaoFinalizacao {
  return valor === 'perguntar' || valor === 'imprimir' || valor === 'naoImprimir'
}

/** `finalizaDireto` + `imprimeFinalizacao` deprecados → enum vigente. */
export function modoImpressaoFromLegacy(
  finalizaDireto: boolean,
  imprimeFinalizacao: boolean
): ModoImpressaoFinalizacao {
  if (!finalizaDireto) return 'perguntar'
  return imprimeFinalizacao ? 'imprimir' : 'naoImprimir'
}

export function parseModoImpressaoFinalizacao(data: Record<string, unknown>): ModoImpressaoFinalizacao {
  if (isModoImpressaoFinalizacao(data.modoImpressaoFinalizacao)) {
    return data.modoImpressaoFinalizacao
  }
  return modoImpressaoFromLegacy(!!data.finalizaDireto, !!data.imprimeFinalizacao)
}

export function parseFinalizaUltimoTef(data: Record<string, unknown>): boolean {
  if (typeof data.finalizaUltimoTef === 'boolean') return data.finalizaUltimoTef
  return !!data.finalizaAutomatico
}

export function parseModoImpressaoFechamentoStone(valor: unknown): string | null {
  if (typeof valor !== 'string') return null
  const trimmed = valor.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function parsePreferenciasFinalizacaoDeApi(raw: unknown): PreferenciasFinalizacaoTerminal {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PREFERENCIAS_FINALIZACAO }
  const data = raw as Record<string, unknown>
  return {
    modoImpressaoFinalizacao: parseModoImpressaoFinalizacao(data),
    finalizaUltimoTef: parseFinalizaUltimoTef(data),
    modoImpressaoFechamentoStone: parseModoImpressaoFechamentoStone(data.modoImpressaoFechamentoStone),
  }
}

export function terminalIdDePreferencia(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null
  const data = raw as Record<string, unknown>
  if (typeof data.terminalId === 'string' && data.terminalId.trim()) return data.terminalId
  const terminal = data.terminal
  if (terminal && typeof terminal === 'object') {
    const id = (terminal as Record<string, unknown>).id
    if (typeof id === 'string' && id.trim()) return id
  }
  return null
}

/** Liga o override Stone em texto; desligado zera o campo (padrão por arquivo). */
export function valorModoStoneAoAlternar(ligado: boolean, atual: string | null): string | null {
  if (!ligado) return null
  const trimmed = atual?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : MODO_IMPRESSAO_STONE_TEXTO
}

export function montarCamposUpsertPreferenciasFinalizacao(
  prefs: PreferenciasFinalizacaoTerminal
): Pick<
  CamposUpsertPreferenciasTerminal,
  'modoImpressaoFinalizacao' | 'finalizaUltimoTef' | 'modoImpressaoFechamentoStone'
> {
  return {
    modoImpressaoFinalizacao: prefs.modoImpressaoFinalizacao,
    finalizaUltimoTef: prefs.finalizaUltimoTef,
    modoImpressaoFechamentoStone: prefs.modoImpressaoFechamentoStone,
  }
}
