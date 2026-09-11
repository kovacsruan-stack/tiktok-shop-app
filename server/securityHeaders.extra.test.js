import { describe, expect, it } from 'vitest'
import { securityHeaders } from './securityHeaders.js'

describe('security header policy', () => {
  it('disables browser access to sensitive device capabilities', () => {
    const headers = securityHeaders()
    expect(headers['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()')
    expect(headers['X-Content-Type-Options']).toBe('nosniff')
    expect(headers['X-Frame-Options']).toBe('DENY')
  })
})
