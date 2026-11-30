import { describe, expect, it } from 'vitest'
import {
  formatarAgendaSlotDelivery,
  formatarFormaPagamentoKanbanCard,
  formatarPrevisaoEntregaKanbanCard,
  resolverPrevisaoEntregaKanbanCardDisplay,
  rotuloFormaCobrancaKanbanCard,
} from '@/src/presentation/components/features/kanban/utils/kanbanDeliveryCardDisplay'
import { VendaUnificadaDTO } from '@/features/kanban/hooks/useVendasUnificadas'

function criarVendaDelivery(partial: Partial<VendaUnificadaDTO> = {}): VendaUnificadaDTO {
  const base = new VendaUnificadaDTO(
    'ped-1',
    10,
    'V0010',
    'delivery',
    'GESTOR',
    'venda_gestor',
    80,
    0,
    0,
    '2026-06-15T10:00:00.000Z',
    null,
    null,
    { id: 'c1', nome: 'Cliente' },
    false,
    null,
    null,
    { id: '', nome: '—' }
  )
  return Object.assign(base, partial)
}

describe('kanbanDeliveryCardDisplay', () => {
  it('formata previsão por ISO ou minutos estimados', () => {
    const comIso = criarVendaDelivery({
      previsaoEntregaEm: '2026-06-15T10:45:00.000Z',
      tempoTotalEstimadoSegundos: 1800,
    })
    expect(formatarPrevisaoEntregaKanbanCard(comIso)).toMatch(/\d{2}:\d{2}/)

    const soMinutos = criarVendaDelivery({
      previsaoEntregaEm: null,
      tempoTotalEstimadoSegundos: 1800,
    })
    expect(formatarPrevisaoEntregaKanbanCard(soMinutos)).toBe('30 min')
  })

  it('rotula forma de cobrança por fluxo e tipo de atendimento', () => {
    expect(rotuloFormaCobrancaKanbanCard('entrega', 'ja_pago')).toBe('Já foi pago')
    expect(rotuloFormaCobrancaKanbanCard('entrega', 'cobrar_entregador')).toBe(
      'Cobrar na entrega'
    )
    expect(rotuloFormaCobrancaKanbanCard('retirada', 'cobrar_entregador')).toBe(
      'Cobrança na retirada'
    )
    expect(rotuloFormaCobrancaKanbanCard(null, 'cobrar_entregador')).toBe('A cobrar')
  })

  it('formata forma de pagamento pelos ids das cobranças', () => {
    const texto = formatarFormaPagamentoKanbanCard(
      [
        { meioPagamentoId: 'mp1', status: 'paga' },
        { meioPagamentoId: 'mp2', status: 'pendente' },
        { meioPagamentoId: 'mp1', status: 'paga' },
        { meioPagamentoId: 'mp3', status: 'cancelada' },
      ],
      { mp1: 'Dinheiro', mp2: 'PIX' }
    )
    expect(texto).toBe('Dinheiro, PIX')
  })

  it('formata a janela do slot só quando o pedido é agendado', () => {
    expect(
      formatarAgendaSlotDelivery(
        true,
        '2026-06-15T22:00:00.000Z',
        '2026-06-15T22:15:00.000Z',
        'America/Cuiaba'
      )
    ).toBe('15/06, 18:00 – 18:15')
    expect(formatarAgendaSlotDelivery(false, '2026-06-15T22:00:00.000Z', null)).toBeNull()
    expect(formatarAgendaSlotDelivery(true, null, null)).toBeNull()
  })

  it('usa o fuso da loja (não o do navegador) ao formatar agenda', () => {
    // 22:00 UTC = 18:00 em America/Cuiaba (UTC-4) e 19:00 em America/Sao_Paulo (UTC-3)
    expect(
      formatarAgendaSlotDelivery(
        true,
        '2026-03-10T22:00:00.000Z',
        '2026-03-10T22:15:00.000Z',
        'America/Cuiaba'
      )
    ).toBe('10/03, 18:00 – 18:15')
  })

  it('resolve o display do header: agendado tem prioridade sobre o texto de previsão', () => {
    const agendado = criarVendaDelivery({
      pedidoAgendado: true,
      slotInicio: '2026-06-15T22:00:00.000Z',
      slotFim: '2026-06-15T22:15:00.000Z',
      previsaoEntregaEm: '2026-06-15T10:45:00.000Z',
    })
    expect(
      resolverPrevisaoEntregaKanbanCardDisplay(agendado, 'America/Cuiaba')
    ).toMatchObject({
      kind: 'agendado',
      label: '15/06, 18:00 – 18:15',
    })

    const imediato = criarVendaDelivery({
      pedidoAgendado: false,
      previsaoEntregaEm: null,
      tempoTotalEstimadoSegundos: 1800,
    })
    expect(resolverPrevisaoEntregaKanbanCardDisplay(imediato)).toMatchObject({
      kind: 'texto',
      label: '30 min',
    })

    const semPrevisao = criarVendaDelivery({
      pedidoAgendado: false,
      previsaoEntregaEm: null,
      tempoTotalEstimadoSegundos: null,
    })
    expect(resolverPrevisaoEntregaKanbanCardDisplay(semPrevisao)).toBeNull()
  })
})
