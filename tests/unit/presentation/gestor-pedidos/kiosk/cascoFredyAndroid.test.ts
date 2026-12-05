import { describe, expect, it } from 'vitest'
import { TOKEN_USER_AGENT_FREDY_ANDROID } from '@/src/domain/casco/tokensCascoFredy'
import { pedidoVeioDoFredyAndroid } from '@/src/presentation/gestor-pedidos/kiosk/cascoFredyAndroid'

const UA_WINDOWS_FREDY =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Fredy/0.1.6'
const UA_ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 13; SM-T870) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const UA_ANDROID_FREDY = `${UA_ANDROID_CHROME} Fredy/0.1.0 ${TOKEN_USER_AGENT_FREDY_ANDROID}0.1.0`

describe('pedidoVeioDoFredyAndroid (fachada do kiosk)', () => {
  it('reexporta a regra de domínio', () => {
    expect(pedidoVeioDoFredyAndroid(UA_ANDROID_FREDY)).toBe(true)
    expect(pedidoVeioDoFredyAndroid(UA_WINDOWS_FREDY)).toBe(false)
    expect(pedidoVeioDoFredyAndroid(UA_ANDROID_CHROME)).toBe(false)
  })
})
