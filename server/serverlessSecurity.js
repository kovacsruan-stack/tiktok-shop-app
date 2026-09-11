import { authenticateRequest, enforceRateLimit, getClientIp, maxRequestBytes } from './security.js'

function toRequestLike(request) {
  const headers = Object.fromEntries(request.headers.entries())
  return { headers, socket: { remoteAddress: 'serverless' } }
}

export function authorizeServerless(request, pathname) {
  const requestLike = toRequestLike(request)
  const auth = authenticateRequest(requestLike)
  if (!auth.ok) return auth

  const rate = enforceRateLimit(getClientIp(requestLike), pathname)
  return rate.ok ? { ok: true } : rate
}

export async function readJsonRequest(request) {
  const limit = maxRequestBytes()
  const declared = Number(request.headers.get('content-length') || 0)
  if (declared > limit) {
    const error = new Error('Payload excede o limite permitido.')
    error.status = 413
    error.code = 'REQUEST_TOO_LARGE'
    throw error
  }

  if (!request.body) return {}

  const reader = request.body.getReader()
  const chunks = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > limit) {
        await reader.cancel()
        const error = new Error('Payload excede o limite permitido.')
        error.status = 413
        error.code = 'REQUEST_TOO_LARGE'
        throw error
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }

  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}
