import { isSunmiInnerPrinterRef } from '@/src/domain/estacao-impressao/sunmiInnerPrinterRef'

export type TcpPrinterRef = {
  host: string
  port: number
}

function octetoIpv4(parte: string): boolean {
  if (!/^\d{1,3}$/.test(parte)) return false
  const n = Number(parte)
  return n >= 0 && n <= 255
}

export function ipv4Valido(host: string): boolean {
  const partes = host.split('.')
  return partes.length === 4 && partes.every(octetoIpv4)
}

/** Digitação de IPv4: só dígitos e pontos, no máximo 4 octetos de 3 dígitos. */
export function sanitizarRascunhoIpv4(texto: string): string {
  const partes = texto.replace(/[^\d.]/g, '').split('.').slice(0, 4)
  return partes.map(parte => parte.slice(0, 3)).join('.')
}

/** Prefixo `tcp://` ainda em edição — não é spooler Windows. */
export function refTcpEmEdicao(ref: string): boolean {
  return ref.trim().toLowerCase().startsWith('tcp://')
}

/** No APK, apaga nome de impressora local. Mantém rascunho `tcp://` e InnerPrinter Sunmi. */
export function vinculoFisicoIncompativelComApk(nome: string): boolean {
  const t = nome.trim()
  if (!t || refTcpEmEdicao(t) || isTcpPrinterRef(t) || isSunmiInnerPrinterRef(t)) return false
  return true
}

export function sanitizarRascunhoPorta(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 5)
}

export function portaTcpValida(raw: string): number | null {
  if (!/^\d{1,5}$/.test(raw)) return null
  const port = Number.parseInt(raw, 10)
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null
  return port
}

/** Interpreta `tcp://HOST:PORTA`, `HOST:PORTA` ou IP com porta 9100 padrão. */
export function parseTcpPrinterRef(ref: string): TcpPrinterRef | null {
  const trimmed = ref.trim()
  if (!trimmed) return null

  const tcpMatch = trimmed.match(/^tcp:\/\/([^:/]+):(\d{1,5})$/i)
  if (tcpMatch) {
    const port = portaTcpValida(tcpMatch[2])
    if (port == null) return null
    const host = tcpMatch[1]
    if (host.includes('.') && /^\d/.test(host) && !ipv4Valido(host)) return null
    return { host, port }
  }

  const ipPortMatch = trimmed.match(/^(\d{1,3}(?:\.\d{1,3}){3}):(\d{1,5})$/)
  if (ipPortMatch) {
    const port = portaTcpValida(ipPortMatch[2])
    if (port == null || !ipv4Valido(ipPortMatch[1])) return null
    return { host: ipPortMatch[1], port }
  }

  const ipOnlyMatch = trimmed.match(/^(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (ipOnlyMatch && ipv4Valido(ipOnlyMatch[1])) {
    return { host: ipOnlyMatch[1], port: 9100 }
  }

  return null
}

export function isTcpPrinterRef(ref: string): boolean {
  return parseTcpPrinterRef(ref) !== null
}

export function formatTcpPrinterRef(host: string, port: number | string): string {
  return `tcp://${host.trim()}:${port}`
}
