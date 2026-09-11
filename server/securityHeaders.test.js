import { describe, expect, it } from 'vitest'
import { securityHeaders } from './securityHeaders.js'

describe('security headers', () => {
  it('returns the baseline security headers with defaults', () => {
    expect(securityHeaders()).toEqual({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
  })

  it('preserves the response-specific content and cache policies', () => {
    expect(securityHeaders({
      contentType: 'text/html; charset=utf-8',
      cacheControl: 'public, max-age=60',
    })).toMatchObject({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    })
  })
})
