import { MENSAGEM_ENDERECO_FORA_COBERTURA } from '@/src/domain/policies/pedido/cotacaoEntregaPolicy'

export const LABEL_BOTAO_CONFIGURAR_COBERTURA = 'Configurar cobertura'

/** Atendente no kiosk (Fredy / Gestor) não abre configuração — só Chrome. */
export const MENSAGEM_ATENDENTE_ENDERECO_FORA_COBERTURA =
  'Este endereço está fora da área de cobertura. Peça para ajustar a área ou fale com o suporte.'

/**
 * `kiosk: null` = ainda não hidratou — mensagem genérica, sem botão
 * (evita o botão piscar no Fredy e o texto de atendente piscar no Chrome).
 */
export function resolverAlertaForaCobertura(kiosk: boolean | null): {
  texto: string
  mostrarBotao: boolean
} {
  if (kiosk === true) {
    return { texto: MENSAGEM_ATENDENTE_ENDERECO_FORA_COBERTURA, mostrarBotao: false }
  }
  if (kiosk === false) {
    return { texto: MENSAGEM_ENDERECO_FORA_COBERTURA, mostrarBotao: true }
  }
  return { texto: MENSAGEM_ENDERECO_FORA_COBERTURA, mostrarBotao: false }
}
