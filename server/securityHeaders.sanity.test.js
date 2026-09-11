import { describe, expect, it } from 'vitest'
import { securityHeaders } from './securityHeaders.js'

describe('securityHeaders sanity', () => {
  it('returns an object with the required security fields', () => {
    const headers = securityHeaders()
    for (const name of ['X-Content-Type-Options', 'Referrer-Policy', 'X-Frame-Options', 'Permissions-Policy']) {
      expect(headers[name]).toBeTruthy()
    }
  })
})
