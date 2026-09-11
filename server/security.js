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
])
const buckets = new Map()
const MAX_BUCKETS = 5000
const MAX_BUCKETS = 5000
const MAX_BUCKETS = 5000
const MAX_BUCKETS = 5000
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

export function getClientIp(request) {
  const forwarded = String(request.headers['x-forwarded-for'] || '').split(',')[0].trim()
  return forwarded || request.socket.remoteAddress || 'unknown'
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

export function assertSafeExternalUrl(value) {
  let parsed
  try { parsed = new URL(String(value || '').trim()) } catch { return false }
  if (parsed.protocol !== 'https:') return false

  const hostname = parsed.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local')) return false
  if (hostname === '0.0.0.0' || hostname === '::' || hostname === '[::1]') return false

  if (net.isIP(hostname)) {
    if (net.isIPv4(hostname)) {
      const [a, b] = hostname.split('.').map(Number)
      if (a === 10 || a === 127 || a === 0) return false
      if (a === 169 && b === 254) return false
      if (a === 172 && b >= 16 && b <= 31) return false
      if (a === 192 && b === 168) return false
    } else if (hostname === '::1' || hostname.startsWith('fc') || hostname.startsWith('fd') || hostname.startsWith('fe80')) {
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

export const MAX_IMAGE_CONCEPTS = 3
export const MAX_IMAGE_PROMPT_LENGTH = 9000

export function isAllowedReferenceMime(value = '') {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())
}

export const MAX_IMAGE_CONCEPTS = 3
export const MAX_IMAGE_PROMPT_LENGTH = 9000

export function isAllowedReferenceMime(value = '') {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())
}

export const MAX_IMAGE_CONCEPTS = 3
export const MAX_IMAGE_PROMPT_LENGTH = 9000

export function isAllowedReferenceMime(value = '') {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())
}

export const MAX_IMAGE_CONCEPTS = 3
export const MAX_IMAGE_PROMPT_LENGTH = 9000

export function isAllowedReferenceMime(value = '') {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(String(value).toLowerCase())
}
