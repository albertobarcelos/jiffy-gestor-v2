import { describe, expect, it } from 'vitest'
import {
  resolverAlertaForaCobertura,
} from '@/src/presentation/components/features/pedidos/utils/coberturaEntregaPedidoAlerta'

describe('resolverAlertaForaCobertura', () => {
  it('no Chrome mostra o botão de configurar', () => {
    const alerta = resolverAlertaForaCobertura(false)
    expect(alerta.mostrarBotao).toBe(true)
    expect(alerta.texto).toMatch(/fora da área de cobertura/i)
  })

  it('no Fredy e no Gestor kiosk esconde o botão e orienta o atendente', () => {
    const alerta = resolverAlertaForaCobertura(true)
    expect(alerta.mostrarBotao).toBe(false)
    expect(alerta.texto).toMatch(/ajustar a área/i)
    expect(alerta.texto).toMatch(/suporte/i)
  })

  it('antes de hidratar não mostra o botão', () => {
    expect(resolverAlertaForaCobertura(null).mostrarBotao).toBe(false)
  })
})
