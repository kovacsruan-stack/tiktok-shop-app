import { describe, expect, it } from 'vitest'
import { securityHeaders } from './security.js'

describe('securityHeaders', () => {
  it('returns defensive defaults and preserves explicit response metadata', () => {
    expect(securityHeaders({
      contentType: 'application/json; charset=utf-8',
      cacheControl: 'no-store',
    })).toEqual({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
  })
})
