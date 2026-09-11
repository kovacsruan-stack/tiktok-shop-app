import { describe, expect, it } from 'vitest'
import { securityHeaders } from './securityHeaders.js'

describe('HTTP security headers', () => {
  it('returns the expected baseline security headers', () => {
    expect(securityHeaders()).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
  })

  it('preserves response-specific content and cache settings', () => {
    expect(securityHeaders({ contentType: 'text/html; charset=utf-8', cacheControl: 'no-cache' })).toMatchObject({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
    })
  })
})
