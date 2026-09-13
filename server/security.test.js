import { afterEach, describe, expect, it } from 'vitest'
import { authenticateRequest, assertSafeExternalUrl, enforceRateLimit, getClientIp, securityHeaders } from './security.js'

afterEach(() => {
  delete process.env.APP_ACCESS_TOKEN
})

describe('API security', () => {
  it('rejects requests when the access token is missing', () => {
    const result = authenticateRequest({ headers: {}, socket: { remoteAddress: '127.0.0.1' } })
    expect(result.ok).toBe(false)
    expect(result.status).toBe(503)
  })

  it('accepts the configured bearer token and derives a stable server identity', () => {
    process.env.APP_ACCESS_TOKEN = 'test-token-1234567890'
    const request = value => ({ headers: { authorization: `Bearer ${value}` }, socket: { remoteAddress: '127.0.0.1' } })
    expect(authenticateRequest(request('wrong-token')).ok).toBe(false)
    const first = authenticateRequest(request('test-token-1234567890'))
    const second = authenticateRequest(request('test-token-1234567890'))
    expect(first.ok).toBe(true)
    expect(first.userId).toMatch(/^panel:[a-f0-9]{32}$/)
    expect(second.userId).toBe(first.userId)
  })

  it('uses the trusted Cloudflare client IP instead of a spoofable forwarded value', () => {
    const request = {
      headers: {
        'cf-connecting-ip': '203.0.113.25',
        'x-forwarded-for': '198.51.100.99, 203.0.113.25',
      },
      socket: { remoteAddress: '10.0.0.2' },
    }
    expect(getClientIp(request)).toBe('203.0.113.25')
  })

  it('falls back to the socket address when trusted proxy data is absent or invalid', () => {
    expect(getClientIp({ headers: { 'x-forwarded-for': '198.51.100.99' }, socket: { remoteAddress: '10.0.0.2' } })).toBe('10.0.0.2')
    expect(getClientIp({ headers: { 'cf-connecting-ip': 'not-an-ip' }, socket: { remoteAddress: '10.0.0.3' } })).toBe('10.0.0.3')
  })

  it('blocks private and otherwise unsafe external URLs across IPv4 and IPv6', () => {
    expect(assertSafeExternalUrl('http://example.com/product')).toBe(false)
    expect(assertSafeExternalUrl('https://localhost/product')).toBe(false)
    expect(assertSafeExternalUrl('https://127.0.0.1/product')).toBe(false)
    expect(assertSafeExternalUrl('https://10.0.0.1/product')).toBe(false)
    expect(assertSafeExternalUrl('https://172.16.0.1/product')).toBe(false)
    expect(assertSafeExternalUrl('https://192.168.1.1/product')).toBe(false)
    expect(assertSafeExternalUrl('https://169.254.169.254/latest/meta-data')).toBe(false)
    expect(assertSafeExternalUrl('https://[::1]/product')).toBe(false)
    expect(assertSafeExternalUrl('https://[::ffff:127.0.0.1]/product')).toBe(false)
    expect(assertSafeExternalUrl('https://[fc00::1]/product')).toBe(false)
    expect(assertSafeExternalUrl('https://[fd00::1]/product')).toBe(false)
    expect(assertSafeExternalUrl('https://[fe80::1]/product')).toBe(false)
    expect(assertSafeExternalUrl('https://example.com/product')).toBe(true)
  })

  it('rejects malformed and non-HTTPS URLs', () => {
    expect(assertSafeExternalUrl('not-a-url')).toBe(false)
    expect(assertSafeExternalUrl('')).toBe(false)
    expect(assertSafeExternalUrl('file:///etc/passwd')).toBe(false)
  })

  it('limits expensive requests per IP and endpoint', () => {
    const ip = `test-${Date.now()}-security`
    for (let index = 0; index < 5; index += 1) expect(enforceRateLimit(ip, '/api/images/generate').ok).toBe(true)
    const blocked = enforceRateLimit(ip, '/api/images/generate')
    expect(blocked.ok).toBe(false)
    expect(blocked.status).toBe(429)
  })

  it('provides defensive defaults for HTTP responses', () => {
    expect(securityHeaders({ contentType: 'application/json; charset=utf-8' })).toEqual({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    })
  })
})
