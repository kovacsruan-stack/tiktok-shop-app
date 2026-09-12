import { afterEach, describe, expect, it } from 'vitest'
import { clearIdempotencyStore, createIdempotencyKey, getIdempotentResponse, rememberIdempotentResponse } from './idempotency.js'

afterEach(() => clearIdempotencyStore())

describe('idempotency', () => {
  it('reads the idempotency header', () => {
    expect(createIdempotencyKey({ headers: { 'idempotency-key': ' abc-123 ' } })).toBe('abc-123')
  })

  it('returns a remembered response before expiry', () => {
    rememberIdempotentResponse('k1', { status: 202 }, 1000, 100)
    expect(getIdempotentResponse('k1', 500)).toEqual({ status: 202 })
  })

  it('expires remembered responses', () => {
    rememberIdempotentResponse('k1', { status: 202 }, 1000, 100)
    expect(getIdempotentResponse('k1', 1100)).toEqual({ status: 202 })
    expect(getIdempotentResponse('k1', 1101)).toBeNull()
  })
})
