import { describe, expect, it } from 'vitest'
import { securityHeaders } from './securityHeaders.js'

describe('security header policy', () => {
  it('keeps framing and capability restrictions enabled', () => {
    const headers = securityHeaders()
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(headers['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()')
  })
})
