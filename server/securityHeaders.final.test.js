import { describe, expect, it } from 'vitest'
import { securityHeaders } from './securityHeaders.js'

describe('security headers final contract', () => {
  it('exposes the expected baseline policy', () => {
    expect(securityHeaders()).toMatchObject({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
    })
  })
})
