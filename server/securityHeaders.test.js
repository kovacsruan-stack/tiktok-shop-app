import { describe, expect, it } from 'vitest'
import { securityHeaders } from './securityHeaders.js'

describe('securityHeaders', () => {
  it('aplica headers defensivos mantendo content type e cache configuráveis', () => {
    expect(securityHeaders({ contentType: 'application/json', cacheControl: 'no-store' })).toEqual({
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
  })

  it('fornece defaults seguros', () => {
    expect(securityHeaders()).toEqual({
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
  })
})
