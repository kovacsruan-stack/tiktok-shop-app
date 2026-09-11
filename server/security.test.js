import { afterEach, describe, expect, it } from 'vitest'
import { authenticateRequest, assertSafeExternalUrl, enforceRateLimit } from './security.js'

afterEach(() => {
  delete process.env.APP_ACCESS_TOKEN
})

describe('API security', () => {
  it('rejects requests when the access token is missing', () => {
    const result = authenticateRequest({ headers: {}, socket: { remoteAddress: '127.0.0.1' } })
    expect(result.ok).toBe(false)
    expect(result.status).toBe(503)
  })

  it('accepts the configured bearer token and rejects the wrong token', () => {
    process.env.APP_ACCESS_TOKEN = 'test-token-1234567890'
    const request = value => ({ headers: { authorization: `Bearer ${value}` }, socket: { remoteAddress: '127.0.0.1' } })
    expect(authenticateRequest(request('wrong-token')).ok).toBe(false)
    expect(authenticateRequest(request('test-token-1234567890')).ok).toBe(true)
  })

  it('blocks obvious private or unsafe external URLs', () => {
    expect(assertSafeExternalUrl('http://example.com/product')).toBe(false)
    expect(assertSafeExternalUrl('https://localhost/product')).toBe(false)
    expect(assertSafeExternalUrl('https://127.0.0.1/product')).toBe(false)
    expect(assertSafeExternalUrl('https://10.0.0.1/product')).toBe(false)
    expect(assertSafeExternalUrl('https://172.16.0.1/product')).toBe(false)
    expect(assertSafeExternalUrl('https://192.168.1.10/product')).toBe(false)
    expect(assertSafeExternalUrl('https://169.254.169.254/latest/meta-data')).toBe(false)
    expect(assertSafeExternalUrl('https://[::1]/product')).toBe(false)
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
})
