import { createIdempotencyKey, getIdempotentResponse, rememberIdempotentResponse } from './idempotency.js'

export async function runIdempotentMedia(request, scope, handler) {
  const rawKey = createIdempotencyKey(request)
  const key = rawKey ? `${scope}:${rawKey}` : ''
  if (!key) return { ...(await handler()), replayed: false }

  const cached = getIdempotentResponse(key)
  if (cached) return { ...cached, replayed: true }

  const result = await handler()
  if (result && Number(result.status) < 500 && result.payload !== undefined) {
    rememberIdempotentResponse(key, { status: result.status, payload: result.payload })
  }
  return { ...result, replayed: false }
}
