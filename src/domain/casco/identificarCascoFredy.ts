import {
  TOKEN_USER_AGENT_FREDY,
  TOKEN_USER_AGENT_FREDY_ANDROID,
  TOKEN_USER_AGENT_JIFFY_FLOW,
} from './tokensCascoFredy'

export type CascoFredy = 'nenhum' | 'windows' | 'android'

export function identificarCascoFredy(userAgent: string | null | undefined): CascoFredy {
  const ua = String(userAgent ?? '')
  const ehFredy =
    ua.includes(TOKEN_USER_AGENT_FREDY) || ua.includes(TOKEN_USER_AGENT_JIFFY_FLOW)
  if (!ehFredy) return 'nenhum'
  if (ua.includes(TOKEN_USER_AGENT_FREDY_ANDROID) || /Android/i.test(ua)) return 'android'
  return 'windows'
}

export function pedidoVeioDoFredyAndroid(userAgent: string | null | undefined): boolean {
  return identificarCascoFredy(userAgent) === 'android'
}
