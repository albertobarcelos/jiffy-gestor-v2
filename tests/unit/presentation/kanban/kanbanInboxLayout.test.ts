import { describe, expect, it } from 'vitest'
import {
  etapaInboxEhOperacional,
  primeiraEtapaInboxComPedido,
  resolverEtapaInboxSelecionada,
  rotuloCurtoEtapaInbox,
} from '@/src/presentation/components/features/kanban/utils/kanbanInboxLayout'

const COLUNAS_DELIVERY = [
  { id: 'NOVOS_PEDIDOS', title: 'Novos Pedidos' },
  { id: 'EM_PREPARO', title: 'Em Preparo' },
  { id: 'PRONTO_ENTREGA', title: 'Pronto para entrega' },
  { id: 'EM_ROTA', title: 'Em Rota / Retirada' },
  { id: 'FINALIZADAS', title: 'Entregues' },
]

function qtd(mapa: Record<string, number>) {
  return (id: string) => mapa[id] ?? 0
}

describe('rotuloCurtoEtapaInbox', () => {
  it('encurta as etapas operacionais e preserva Entregues/Finalizadas', () => {
    expect(rotuloCurtoEtapaInbox(COLUNAS_DELIVERY[0])).toBe('Novos')
    expect(rotuloCurtoEtapaInbox(COLUNAS_DELIVERY[1])).toBe('Preparo')
    expect(rotuloCurtoEtapaInbox(COLUNAS_DELIVERY[2])).toBe('Pronto')
    expect(rotuloCurtoEtapaInbox(COLUNAS_DELIVERY[3])).toBe('Rota')
    expect(rotuloCurtoEtapaInbox(COLUNAS_DELIVERY[4])).toBe('Entregues')
    expect(rotuloCurtoEtapaInbox({ id: 'FINALIZADAS', title: 'Finalizadas' })).toBe('Finalizadas')
    expect(rotuloCurtoEtapaInbox({ id: 'REJEITADAS', title: 'Rejeitadas' })).toBe('Rejeitadas')
  })
})

describe('etapaInboxEhOperacional', () => {
  it('separa cozinha/rota do arquivo fiscal', () => {
    expect(etapaInboxEhOperacional('EM_PREPARO')).toBe(true)
    expect(etapaInboxEhOperacional('FINALIZADAS')).toBe(false)
  })
})

describe('primeiraEtapaInboxComPedido', () => {
  it('escolhe a primeira etapa operacional com pedido', () => {
    expect(
      primeiraEtapaInboxComPedido(
        COLUNAS_DELIVERY,
        qtd({ EM_PREPARO: 3, PRONTO_ENTREGA: 1, FINALIZADAS: 8 })
      )
    ).toBe('EM_PREPARO')
  })

  it('prioriza Novos quando também há preparo', () => {
    expect(
      primeiraEtapaInboxComPedido(COLUNAS_DELIVERY, qtd({ NOVOS_PEDIDOS: 1, EM_PREPARO: 4 }))
    ).toBe('NOVOS_PEDIDOS')
  })

  it('só cai no arquivo quando o operacional está vazio', () => {
    expect(primeiraEtapaInboxComPedido(COLUNAS_DELIVERY, qtd({ FINALIZADAS: 2 }))).toBe(
      'FINALIZADAS'
    )
  })

  it('cai na primeira coluna se todas estiverem vazias', () => {
    expect(primeiraEtapaInboxComPedido(COLUNAS_DELIVERY, qtd({}))).toBe('NOVOS_PEDIDOS')
  })

  it('retorna null sem colunas', () => {
    expect(primeiraEtapaInboxComPedido([], qtd({}))).toBeNull()
  })
})

describe('resolverEtapaInboxSelecionada', () => {
  it('espera a primeira carga quando ainda não há contagem', () => {
    const r = resolverEtapaInboxSelecionada({
      etapaAtual: null,
      colunas: COLUNAS_DELIVERY,
      quantidade: qtd({}),
      carregando: true,
      jaEscolheu: false,
    })
    expect(r.travar).toBe(false)
    expect(r.etapaId).toBe('NOVOS_PEDIDOS')
  })

  it('não trava no meio da carga mesmo com uma coluna já preenchida', () => {
    const r = resolverEtapaInboxSelecionada({
      etapaAtual: null,
      colunas: COLUNAS_DELIVERY,
      quantidade: qtd({ EM_ROTA: 1 }),
      carregando: true,
      jaEscolheu: false,
    })
    expect(r).toEqual({ etapaId: 'EM_ROTA', travar: false })
  })

  it('trava na primeira etapa com pedido depois da carga', () => {
    const r = resolverEtapaInboxSelecionada({
      etapaAtual: null,
      colunas: COLUNAS_DELIVERY,
      quantidade: qtd({ EM_PREPARO: 2 }),
      carregando: false,
      jaEscolheu: false,
    })
    expect(r).toEqual({ etapaId: 'EM_PREPARO', travar: true })
  })

  it('não troca a aba depois que o operador escolheu', () => {
    const r = resolverEtapaInboxSelecionada({
      etapaAtual: 'PRONTO_ENTREGA',
      colunas: COLUNAS_DELIVERY,
      quantidade: qtd({ NOVOS_PEDIDOS: 3, PRONTO_ENTREGA: 0 }),
      carregando: false,
      jaEscolheu: true,
    })
    expect(r).toEqual({ etapaId: 'PRONTO_ENTREGA', travar: true })
  })

  it('recoloca se a coluna escolhida sumir', () => {
    const r = resolverEtapaInboxSelecionada({
      etapaAtual: 'EM_ROTA',
      colunas: COLUNAS_DELIVERY.filter(c => c.id !== 'EM_ROTA'),
      quantidade: qtd({ EM_PREPARO: 1 }),
      carregando: false,
      jaEscolheu: true,
    })
    expect(r.etapaId).toBe('EM_PREPARO')
    expect(r.travar).toBe(true)
  })
})
