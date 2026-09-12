const entries = new Map()
const DEFAULT_TTL_MS = 10 * 60 * 1000

function cleanup(now) {
  for (const [key, entry] of entries) {
    if (entry.expiresAt <= now) entries.delete(key)
  }
}

export function createIdempotencyKey(request, fallback = '') {
  const raw = request?.headers?.['idempotency-key'] || request?.headers?.['Idempotency-Key'] || fallback
  return String(raw || '').trim().slice(0, 200)
}

export function getIdempotentResponse(key, now = Date.now()) {
  cleanup(now)
  if (!key) return null
  const entry = entries.get(key)
  return entry ? entry.value : null
}

export function rememberIdempotentResponse(key, value, ttlMs = DEFAULT_TTL_MS, now = Date.now()) {
  if (!key) return
  entries.set(key, { value, expiresAt: now + ttlMs })
}

export function clearIdempotencyStore() {
  entries.clear()
}
