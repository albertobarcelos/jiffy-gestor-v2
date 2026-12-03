/**
 * Headers do BFF Next → API Jiffy (só server).
 * A Cloudflare na frente da API exige X-Proxy-Key; o IP real do cliente vai em X-Client-IP.
 */

export type RequestComIpVercel = Request & { ip?: string | null }

function isIpv4(value: string): boolean {
  const parts = value.split('.')
  if (parts.length !== 4) return false
  return parts.every(part => {
    if (!/^\d{1,3}$/.test(part)) return false
    const n = Number(part)
    return n >= 0 && n <= 255
  })
}

function isIpv6(value: string): boolean {
  const v = value.replace(/^\[/, '').replace(/\]$/, '')
  if (!v.includes(':') || /[^0-9a-fA-F:.]/.test(v)) return false
  const groups = v.split(':').filter(Boolean)
  return groups.length >= 2 && groups.length <= 8
}

export function isIpValido(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return false
  return isIpv4(trimmed) || isIpv6(trimmed)
}

export function clientIpFromRequest(request: RequestComIpVercel): string | null {
  const fromVercel = typeof request.ip === 'string' ? request.ip.trim() : ''
  if (fromVercel && isIpValido(fromVercel)) return fromVercel

  const forwarded = request.headers.get('x-forwarded-for')
  const firstHop = forwarded?.split(',')[0]?.trim()
  if (firstHop && isIpValido(firstHop)) return firstHop

  const realIp = request.headers.get('x-real-ip')?.trim()
  if (realIp && isIpValido(realIp)) return realIp

  const vercelForwarded = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
  if (vercelForwarded && isIpValido(vercelForwarded)) return vercelForwarded

  return null
}

export function clientIpFromHeaderList(headerList: {
  get(name: string): string | null
}): string | null {
  const forwarded = headerList.get('x-forwarded-for')
  const firstHop = forwarded?.split(',')[0]?.trim()
  if (firstHop && isIpValido(firstHop)) return firstHop

  const realIp = headerList.get('x-real-ip')?.trim()
  if (realIp && isIpValido(realIp)) return realIp

  const vercelForwarded = headerList.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
  if (vercelForwarded && isIpValido(vercelForwarded)) return vercelForwarded

  return null
}

function isRuntimeNode(): boolean {
  return typeof process !== 'undefined' && Boolean(process.versions?.node)
}

export function aplicarHeadersProxyJiffy(
  headers: Headers,
  request?: RequestComIpVercel
): void {
  if (!isRuntimeNode()) return

  const proxyKey = process.env.JIFFY_PROXY_KEY?.trim()
  if (proxyKey) {
    headers.set('X-Proxy-Key', proxyKey)
  }

  if (headers.get('X-Client-IP')) return

  const clientIp = request ? clientIpFromRequest(request) : null
  if (clientIp) {
    headers.set('X-Client-IP', clientIp)
  }
}

export async function clientIpFromNextHeaders(): Promise<string | null> {
  if (!isRuntimeNode()) return null
  try {
    const { headers } = await import('next/headers')
    const headerList = await headers()
    return clientIpFromHeaderList(headerList)
  } catch {
    return null
  }
}

export async function aplicarHeadersProxyJiffyNoServidor(
  headers: Headers,
  options?: { request?: RequestComIpVercel; skipIpDoContexto?: boolean }
): Promise<void> {
  aplicarHeadersProxyJiffy(headers, options?.request)
  if (!isRuntimeNode()) return
  if (options?.skipIpDoContexto) return
  if (headers.get('X-Client-IP')) return
  const ip = await clientIpFromNextHeaders()
  if (ip) headers.set('X-Client-IP', ip)
}

export function headersInitProxyJiffy(
  request: RequestComIpVercel,
  extra?: HeadersInit
): Headers {
  const headers = extra ? new Headers(extra) : new Headers()
  aplicarHeadersProxyJiffy(headers, request)
  return headers
}

export function headersEncaminharIpCliente(request: RequestComIpVercel): Record<string, string> {
  const headers = new Headers()
  aplicarHeadersProxyJiffy(headers, request)
  const ip = clientIpFromRequest(request)
  if (ip) {
    headers.set('X-Forwarded-For', ip)
    headers.set('X-Real-IP', ip)
  }
  return Object.fromEntries(headers.entries())
}
