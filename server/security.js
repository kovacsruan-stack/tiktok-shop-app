import crypto from 'node:crypto'
import net from 'node:net'

const WINDOW_MS = 60_000
const limits = new Map([
  ['/api/images/generate', 5],
  ['/api/video/generate', 3],
  ['/api/models/analyze', 20],
  ['/api/discovery', 30],
  ['/api/product/import', 20],
  ['/api/providers', 20],
  ['/api/providers/test', 20],
  ['/api/ai/product', 20],
  ['/api/ai/creative', 20],
  ['/api/ai/model', 20],
  ['/api/ai/quality', 10],
  ['/api/ai/copy', 20],
  ['/api/ai/video-script', 20],
  ['/api/ai/performance', 10],
  ['/api/ai/copilot', 30],
  ['/api/ai/knowledge', 20],
])
const buckets = new Map()
const MAX_BUCKETS = 5000

function configuredToken() {
  return String(process.env.APP_ACCESS_TOKEN || '').trim()
}

function tokenMatches(provided, expected) {
  const left = Buffer.from(String(provided || ''))
  const right = Buffer.from(expected)
  if (left.length !== right.length) return false
  return crypto.timingSafeEqual(left, right)
}

export function authenticateRequest(request) {
  const expected = configuredToken()
  if (!expected) return { ok: false, status: 503, code: 'APP_ACCESS_TOKEN_MISSING', message: 'O token de acesso do painel não está configurado no servidor.' }

  const authorization = String(request.headers.authorization || '')
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || request.headers['x-app-access-token'] || ''
  if (!tokenMatches(bearer, expected)) return { ok: false, status: 401, code: 'APP_AUTH_REQUIRED', message: 'Acesso não autorizado. Informe o token do painel.' }
  return { ok: true }
}

function validClientIp(value) {
  const normalized = String(value || '').trim()
  return normalized && net.isIP(normalized) ? normalized : ''
}

export function getClientIp(request) {
  const cloudflareIp = validClientIp(request.headers['cf-connecting-ip'])
  if (cloudflareIp) return cloudflareIp
  return validClientIp(request.socket.remoteAddress) || 'unknown'
}

export function enforceRateLimit(ip, pathname) {
  if (buckets.size > MAX_BUCKETS) {
    const now = Date.now()
    for (const [key, value] of buckets) {
      if (now - value.startedAt >= WINDOW_MS) buckets.delete(key)
    }
  }
  const limit = limits.get(pathname)
  if (!limit) return { ok: true }

  const key = `${pathname}:${ip}`
  const now = Date.now()
  const current = buckets.get(key)
  if (!current || now - current.startedAt >= WINDOW_MS) {
    buckets.set(key, { startedAt: now, count: 1 })
    return { ok: true, remaining: limit - 1 }
  }

  if (current.count >= limit) {
    const retryAfter = Math.max(1, Math.ceil((WINDOW_MS - (now - current.startedAt)) / 1000))
    return { ok: false, status: 429, code: 'RATE_LIMITED', message: 'Limite de solicitações atingido. Aguarde antes de tentar novamente.', retryAfter }
  }

  current.count += 1
  return { ok: true, remaining: limit - current.count }
}

function normalizeMappedIpv4(address) {
  const normalized = String(address || '').toLowerCase()
  if (!normalized.startsWith('::ffff:')) return normalized

  const mapped = normalized.slice('::ffff:'.length)
  if (net.isIPv4(mapped)) return mapped

  const hextets = mapped.split(':')
  if (hextets.length !== 2 || !hextets.every((part) => /^[0-9a-f]{1,4}$/.test(part))) return normalized

  const high = Number.parseInt(hextets[0], 16)
  const low = Number.parseInt(hextets[1], 16)
  return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`
}

export function assertSafeExternalUrl(value) {
  let parsed
  try { parsed = new URL(String(value || '').trim()) } catch { return false }
  if (parsed.protocol !== 'https:') return false

  const hostname = parsed.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) return false
  if (hostname === '0.0.0.0' || hostname === '::' || hostname === '[::1]') return false

  const ipHostname = hostname.startsWith('[') && hostname.endsWith(']') ? hostname.slice(1, -1) : hostname
  const normalizedIp = normalizeMappedIpv4(ipHostname)
  if (net.isIP(normalizedIp)) {
    if (net.isIPv4(normalizedIp)) {
      const [a, b] = normalizedIp.split('.').map(Number)
      if (a === 10 || a === 127 || a === 0) return false
      if (a === 169 && b === 254) return false
      if (a === 172 && b >= 16 && b <= 31) return false
      if (a === 192 && b === 168) return false
      if (a === 100 && b >= 64 && b <= 127) return false
    } else if (normalizedIp === '::1' || normalizedIp.startsWith('fc') || normalizedIp.startsWith('fd') || normalizedIp.startsWith('fe8') || normalizedIp.startsWith('fe9') || normalizedIp.startsWith('fea') || normalizedIp.startsWith('feb')) {
      return false
    }
  }

  return true
}

export function maxRequestBytes() {
  return 20 * 1024 * 1024
}

export const MAX_IMAGE_CONCEPTS = 3
export const MAX_IMAGE_PROMPT_LENGTH = 9000

export function isAllowedReferenceMime(value = '') {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())
}

export function securityHeaders({ contentType, cacheControl } = {}) {
  return {
    'Content-Type': contentType || 'text/plain; charset=utf-8',
    'Cache-Control': cacheControl || 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }
}
