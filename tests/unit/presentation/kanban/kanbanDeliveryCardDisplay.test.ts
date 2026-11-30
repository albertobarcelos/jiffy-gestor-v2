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
      formatarAgendaSlotDelivery(true, '2026-06-15T18:30:00.000Z', '2026-06-15T19:00:00.000Z')
    ).toMatch(/\d{2}:\d{2} – \d{2}:\d{2}/)
    expect(formatarAgendaSlotDelivery(false, '2026-06-15T18:30:00.000Z', null)).toBeNull()
    expect(formatarAgendaSlotDelivery(true, null, null)).toBeNull()
  })

  it('resolve o display do header: agendado tem prioridade sobre o texto de previsão', () => {
    const agendado = criarVendaDelivery({
      pedidoAgendado: true,
      slotInicio: '2026-06-15T18:30:00.000Z',
      slotFim: '2026-06-15T19:00:00.000Z',
      previsaoEntregaEm: '2026-06-15T10:45:00.000Z',
    })
    expect(resolverPrevisaoEntregaKanbanCardDisplay(agendado)).toMatchObject({ kind: 'agendado' })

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
