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

function portaValida(raw: string): number | null {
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
    const port = portaValida(tcpMatch[2])
    if (port == null) return null
    const host = tcpMatch[1]
    if (host.includes('.') && /^\d/.test(host) && !ipv4Valido(host)) return null
    return { host, port }
  }

  const ipPortMatch = trimmed.match(/^(\d{1,3}(?:\.\d{1,3}){3}):(\d{1,5})$/)
  if (ipPortMatch) {
    const port = portaValida(ipPortMatch[2])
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
