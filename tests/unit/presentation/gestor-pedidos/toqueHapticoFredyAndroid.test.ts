import { describe, expect, it, vi } from 'vitest'
import {
  alvoCliqueDeveVibrar,
  instalarToqueHapticoFredyAndroid,
} from '@/src/presentation/gestor-pedidos/kiosk/toqueHapticoFredyAndroid'

function alvo(matches: Record<string, boolean>) {
  return {
    closest: (seletor: string) => (matches[seletor] ? {} : null),
  }
}

describe('alvoCliqueDeveVibrar', () => {
  it('vibra em botão e não vibra ao digitar no input', () => {
    expect(
      alvoCliqueDeveVibrar(
        alvo({
          'input, textarea, [contenteditable="true"]': false,
          'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], summary, select, label, [data-haptico], .cursor-pointer':
            true,
        })
      )
    ).toBe(true)
    expect(
      alvoCliqueDeveVibrar(
        alvo({
          'input, textarea, [contenteditable="true"]': true,
          'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], summary, select, label, [data-haptico], .cursor-pointer':
            true,
        })
      )
    ).toBe(false)
  })

  it('não instala listener sem ponte nativa', () => {
    const limpar = instalarToqueHapticoFredyAndroid(null)
    expect(typeof limpar).toBe('function')
    limpar()
  })

  it('chama vibrarLeve no clique de botão', () => {
    const listeners = new Map<string, EventListener>()
    const originalDocument = (globalThis as { document?: unknown }).document
    ;(globalThis as { document: unknown }).document = {
      addEventListener(tipo: string, fn: EventListener) {
        listeners.set(tipo, fn)
      },
      removeEventListener(tipo: string) {
        listeners.delete(tipo)
      },
    }
    const vibrarLeve = vi.fn()
    const limpar = instalarToqueHapticoFredyAndroid({ vibrarLeve })
    listeners.get('click')?.({
      target: alvo({
        'input, textarea, [contenteditable="true"]': false,
        'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], summary, select, label, [data-haptico], .cursor-pointer':
          true,
      }),
    } as unknown as Event)
    expect(vibrarLeve).toHaveBeenCalledTimes(1)
    limpar()
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document
    } else {
      ;(globalThis as { document?: unknown }).document = originalDocument
    }
  })
})
