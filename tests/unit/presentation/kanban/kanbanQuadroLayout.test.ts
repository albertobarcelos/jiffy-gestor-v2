import { describe, expect, it } from 'vitest'
import {
  classesKanbanColunaCasco,
  classesKanbanQuadroFaixa,
  classesKanbanQuadroRow,
  quadroDeveSerCompacto,
} from '@/src/presentation/components/features/kanban/utils/kanbanQuadroLayout'

describe('kanbanQuadroLayout', () => {
  it('no Gestor a faixa rola na horizontal e a coluna tem largura fixa', () => {
    expect(classesKanbanQuadroFaixa('gestor')).toContain('overflow-x-auto')
    expect(classesKanbanQuadroRow('gestor')).toContain('w-max')
    expect(classesKanbanColunaCasco('gestor')).toContain('w-80')
    expect(classesKanbanColunaCasco('gestor')).toContain('shrink-0')
  })

  it('no Fredy desktop a faixa preenche a tela e as colunas esticam', () => {
    expect(classesKanbanQuadroFaixa('fredy')).toContain('overflow-hidden')
    expect(classesKanbanQuadroRow('fredy')).toContain('w-full')
    expect(classesKanbanQuadroRow('fredy')).toContain('min-w-0')
    expect(classesKanbanColunaCasco('fredy')).toContain('flex-1')
  })

  it('celular sempre usa inbox, em qualquer superfície', () => {
    expect(
      quadroDeveSerCompacto({
        superficie: 'gestor',
        viewportCelular: true,
        viewportFredyKiosk: true,
        cascoFredyAndroid: false,
      })
    ).toBe(true)
    expect(
      quadroDeveSerCompacto({
        superficie: 'fredy',
        viewportCelular: true,
        viewportFredyKiosk: true,
        cascoFredyAndroid: false,
      })
    ).toBe(true)
  })

  it('Gestor entre 768 e 1023 continua no kanban', () => {
    expect(
      quadroDeveSerCompacto({
        superficie: 'gestor',
        viewportCelular: false,
        viewportFredyKiosk: true,
        cascoFredyAndroid: false,
      })
    ).toBe(false)
  })

  it('Fredy no M11 (800 CSS) usa inbox', () => {
    expect(
      quadroDeveSerCompacto({
        superficie: 'fredy',
        viewportCelular: false,
        viewportFredyKiosk: true,
        cascoFredyAndroid: false,
      })
    ).toBe(true)
  })

  it('Fredy Windows largo mantém o kanban', () => {
    expect(
      quadroDeveSerCompacto({
        superficie: 'fredy',
        viewportCelular: false,
        viewportFredyKiosk: false,
        cascoFredyAndroid: false,
      })
    ).toBe(false)
  })

  it('APK Android usa inbox mesmo deitado (≥1024 CSS)', () => {
    expect(
      quadroDeveSerCompacto({
        superficie: 'fredy',
        viewportCelular: false,
        viewportFredyKiosk: false,
        cascoFredyAndroid: true,
      })
    ).toBe(true)
  })

  it('no celular o quadro compacto empilha colunas se for usado', () => {
    expect(classesKanbanQuadroFaixa('fredy', { compacto: true })).toContain('overflow-y-auto')
    expect(classesKanbanQuadroFaixa('fredy', { compacto: true })).not.toContain('overflow-x-auto')
    expect(classesKanbanQuadroRow('fredy', { compacto: true })).toContain('flex-col')
    expect(classesKanbanColunaCasco('fredy', { compacto: true })).toContain('w-full')
    expect(classesKanbanColunaCasco('fredy', { compacto: true })).toContain('h-auto')
  })
})
