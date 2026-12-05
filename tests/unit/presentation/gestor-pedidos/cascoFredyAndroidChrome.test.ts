import { afterEach, describe, expect, it } from 'vitest'
import {
  aplicarClasseCascoFredyNoDocumento,
  CLASSE_HTML_CASCO_FREDY_ANDROID,
} from '@/src/presentation/gestor-pedidos/layout/classeHtmlCascoFredyAndroid'

describe('aplicarClasseCascoFredyNoDocumento', () => {
  const tokens = new Set<string>()
  const originalDocument = (globalThis as { document?: unknown }).document

  afterEach(() => {
    tokens.clear()
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document
    } else {
      ;(globalThis as { document?: unknown }).document = originalDocument
    }
  })

  it('marca e limpa a classe no documento', () => {
    ;(globalThis as { document: unknown }).document = {
      documentElement: {
        classList: {
          toggle(nome: string, ativo: boolean) {
            if (ativo) tokens.add(nome)
            else tokens.delete(nome)
          },
          contains(nome: string) {
            return tokens.has(nome)
          },
        },
      },
    }

    aplicarClasseCascoFredyNoDocumento(true)
    expect(tokens.has(CLASSE_HTML_CASCO_FREDY_ANDROID)).toBe(true)
    aplicarClasseCascoFredyNoDocumento(false)
    expect(tokens.has(CLASSE_HTML_CASCO_FREDY_ANDROID)).toBe(false)
  })
})
