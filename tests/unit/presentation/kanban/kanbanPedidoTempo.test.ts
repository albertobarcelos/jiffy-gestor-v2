import { describe, expect, it } from 'vitest'
import {
  ancoraInicioPreparoKanban,
  deveExibirCronometroPreparoKanban,
  escolherIsoMaisRecente,
  formatarCronometroMmSs,
  minutosPreparoConcluido,
  relogioPedidoKanban,
} from '@/src/presentation/components/features/kanban/utils/kanbanPedidoTempo'
import { VendaUnificadaDTO } from '@/features/kanban/hooks/useVendasUnificadas'
import { cloneVendaUnificadaDTO } from '@/src/presentation/components/features/kanban/utils/kanbanVendaCacheUpdate'

function criarVenda(partial: Partial<VendaUnificadaDTO> = {}): VendaUnificadaDTO {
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

const INICIO = Date.parse('2026-06-15T10:00:00.000Z')

describe('relogioPedidoKanban — cronômetro de preparo', () => {
  it('em Em preparo conta para cima a partir do início persistido', () => {
    const venda = criarVenda({ dataInicioPreparo: '2026-06-15T10:00:00.000Z' })
    const agoraMs = INICIO + 8 * 60_000
    const relogio = relogioPedidoKanban(venda, agoraMs, {
      colunaId: 'EM_PREPARO',
      slaPreparoMinutos: 30,
    })
    expect(relogio.rotuloDecorrido).toBe('8min')
    expect(relogio.rotuloHa).toBe('8min')
    expect(relogio.rotuloAtraso).toBeNull()
    expect(relogio.tom).toBe('ok')
  })

  it('fica laranja aos 20 minutos e vermelho ao chegar em 30', () => {
    const venda = criarVenda({ dataInicioPreparo: '2026-06-15T10:00:00.000Z' })
    const alerta = relogioPedidoKanban(venda, INICIO + 20 * 60_000, {
      colunaId: 'EM_PREPARO',
      slaPreparoMinutos: 30,
    })
    expect(alerta.rotuloDecorrido).toBe('20min')
    expect(alerta.tom).toBe('alerta')

    const atraso = relogioPedidoKanban(venda, INICIO + 30 * 60_000, {
      colunaId: 'EM_PREPARO',
      slaPreparoMinutos: 30,
    })
    expect(atraso.rotuloDecorrido).toBe('30min')
    expect(atraso.tom).toBe('atraso')
  })

  it('em Pronto congela o tempo entre início e fim do preparo', () => {
    const venda = criarVenda({
      dataInicioPreparo: '2026-06-15T10:00:00.000Z',
      dataFinalizacaoPreparo: '2026-06-15T10:12:00.000Z',
      dataUltimaModificacao: '2026-06-15T10:40:00.000Z',
    })
    const agoraMs = INICIO + 50 * 60_000
    const relogio = relogioPedidoKanban(venda, agoraMs, {
      colunaId: 'PRONTO_ENTREGA',
      slaPreparoMinutos: 30,
    })
    expect(relogio.rotuloDecorrido).toBe('12min')
    expect(relogio.rotuloHa).toBe('12min')
    expect(minutosPreparoConcluido(venda)).toBe(12)
  })

  it('mostra minutos e segundos no cronômetro', () => {
    const venda = criarVenda({ dataInicioPreparo: '2026-06-15T10:00:00.000Z' })
    const agoraMs = INICIO + 6 * 60_000 + 14_000
    const relogio = relogioPedidoKanban(venda, agoraMs, {
      colunaId: 'EM_PREPARO',
      slaPreparoMinutos: 30,
    })
    expect(relogio.rotuloDecorrido).toBe('6min 14s')
    expect(formatarCronometroMmSs(3661)).toBe('1h 1min')
  })

  it('prefere dataInicioPreparo à âncora local', () => {
    const venda = criarVenda({ dataInicioPreparo: '2026-06-15T10:00:00.000Z' })
    expect(ancoraInicioPreparoKanban(venda, '2026-06-15T10:30:00.000Z')).toBe(
      '2026-06-15T10:00:00.000Z'
    )
  })

  it('em Pronto sem o par início+fim não congela — cai no tempo da última mudança', () => {
    const venda = criarVenda({
      dataInicioPreparo: '2026-06-15T10:00:00.000Z',
      dataUltimaModificacao: '2026-06-15T10:40:00.000Z',
    })
    const agoraMs = INICIO + 50 * 60_000
    const relogio = relogioPedidoKanban(venda, agoraMs, {
      colunaId: 'PRONTO_ENTREGA',
      slaPreparoMinutos: 30,
    })
    expect(relogio.rotuloDecorrido).toBe('10min')
    expect(deveExibirCronometroPreparoKanban('PRONTO_ENTREGA', venda)).toBe(false)
  })

  it('esconde o cronômetro congelado nas três superfícies sem o par de datas', () => {
    const semPar = criarVenda({ dataInicioPreparo: '2026-06-15T10:00:00.000Z' })
    const comPar = criarVenda({
      dataInicioPreparo: '2026-06-15T10:00:00.000Z',
      dataFinalizacaoPreparo: '2026-06-15T10:12:00.000Z',
    })
    expect(deveExibirCronometroPreparoKanban('EM_PREPARO', semPar)).toBe(true)
    expect(deveExibirCronometroPreparoKanban('PRONTO_ENTREGA', semPar)).toBe(false)
    expect(deveExibirCronometroPreparoKanban('EM_ROTA', semPar)).toBe(false)
    expect(deveExibirCronometroPreparoKanban('FINALIZADAS', semPar)).toBe(false)
    expect(deveExibirCronometroPreparoKanban('PRONTO_ENTREGA', comPar)).toBe(true)
    expect(deveExibirCronometroPreparoKanban('NOVOS_PEDIDOS', comPar)).toBe(false)
  })

  it('escolhe o instante mais recente por Date.parse, não pela string', () => {
    expect(
      escolherIsoMaisRecente('2026-06-15T10:00:00.000Z', '2026-06-15T07:30:00-03:00')
    ).toBe('2026-06-15T07:30:00-03:00')
  })

  it('a partir de 1 hora some o segundo e a partir de 24h vira dia', () => {
    expect(formatarCronometroMmSs(59 * 60 + 59)).toBe('59min 59s')
    expect(formatarCronometroMmSs(60 * 60)).toBe('1h')
    expect(formatarCronometroMmSs(60 * 60 + 90)).toBe('1h 1min')
    expect(formatarCronometroMmSs(24 * 3600)).toBe('1 dia')
    expect(formatarCronometroMmSs(25 * 3600 + 12 * 60)).toBe('1 dia')
    expect(formatarCronometroMmSs(49 * 3600 + 3 * 60)).toBe('2 dias')
  })

  it('clone não apaga dataInicioPreparo quando o patch manda null', () => {
    const venda = criarVenda({ dataInicioPreparo: '2026-06-15T10:00:00.000Z' })
    const clonada = cloneVendaUnificadaDTO(venda, { dataInicioPreparo: null })
    expect(clonada.dataInicioPreparo).toBe('2026-06-15T10:00:00.000Z')
  })
})
