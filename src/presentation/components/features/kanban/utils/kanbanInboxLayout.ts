import { COLUNAS_KANBAN_OPERACIONAIS } from '@/src/domain/types/kanbanPedido'

const OPERACIONAIS = new Set<string>(COLUNAS_KANBAN_OPERACIONAIS)

const ROTULO_CURTO_ETAPA_INBOX: Record<string, string> = {
  NOVOS_PEDIDOS: 'Novos',
  EM_PREPARO: 'Preparo',
  PRONTO_ENTREGA: 'Pronto',
  EM_ROTA: 'Rota',
  PENDENTE_EMISSAO: 'Pendente',
  COM_FISCAL: 'Com NF',
  REJEITADAS: 'Rejeitadas',
}

export function etapaInboxEhOperacional(id: string): boolean {
  return OPERACIONAIS.has(id)
}

export function rotuloCurtoEtapaInbox(coluna: { id: string; title: string }): string {
  if (coluna.id === 'FINALIZADAS') return coluna.title
  return ROTULO_CURTO_ETAPA_INBOX[coluna.id] ?? coluna.title
}

export function primeiraEtapaInboxComPedido(
  colunas: readonly { id: string }[],
  quantidade: (id: string) => number
): string | null {
  if (colunas.length === 0) return null
  const operacional = colunas.filter(coluna => etapaInboxEhOperacional(coluna.id))
  const arquivo = colunas.filter(coluna => !etapaInboxEhOperacional(coluna.id))
  const comPedido = (lista: readonly { id: string }[]) =>
    lista.find(coluna => quantidade(coluna.id) > 0)
  return comPedido(operacional)?.id ?? comPedido(arquivo)?.id ?? colunas[0].id
}

export function resolverEtapaInboxSelecionada(input: {
  etapaAtual: string | null
  colunas: readonly { id: string }[]
  quantidade: (id: string) => number
  carregando: boolean
  jaEscolheu: boolean
}): { etapaId: string | null; travar: boolean } {
  const { etapaAtual, colunas, quantidade, carregando, jaEscolheu } = input
  if (colunas.length === 0) return { etapaId: null, travar: jaEscolheu }

  if (jaEscolheu) {
    if (etapaAtual && colunas.some(coluna => coluna.id === etapaAtual)) {
      return { etapaId: etapaAtual, travar: true }
    }
    return { etapaId: primeiraEtapaInboxComPedido(colunas, quantidade), travar: true }
  }

  if (carregando) {
    return {
      etapaId: primeiraEtapaInboxComPedido(colunas, quantidade) ?? etapaAtual,
      travar: false,
    }
  }

  return { etapaId: primeiraEtapaInboxComPedido(colunas, quantidade), travar: true }
}
