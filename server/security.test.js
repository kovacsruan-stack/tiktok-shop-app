import { describe, expect, it } from 'vitest'
import { assertSafeExternalUrl, getClientIp } from './security.js'

describe('security helpers', () => {
  it('rejects private and special external URLs', () => {
    expect(assertSafeExternalUrl('http://127.0.0.1')).toBe(false)
    expect(assertSafeExternalUrl('https://127.0.0.1')).toBe(false)
    expect(assertSafeExternalUrl('https://10.0.0.1')).toBe(false)
    expect(assertSafeExternalUrl('https://192.168.1.1')).toBe(false)
    expect(assertSafeExternalUrl('https://169.254.169.254')).toBe(false)
    expect(assertSafeExternalUrl('https://[::1]')).toBe(false)
    expect(assertSafeExternalUrl('https://[::ffff:127.0.0.1]')).toBe(false)
    expect(assertSafeExternalUrl('https://example.com')).toBe(true)
  })

  it('prefers the Cloudflare client IP and ignores spoofed X-Forwarded-For', () => {
    expect(getClientIp({
      headers: {
        'cf-connecting-ip': '203.0.113.25',
        'x-forwarded-for': '10.0.0.1',
      },
      socket: { remoteAddress: '198.51.100.10' },
    })).toBe('203.0.113.25')
  })

  it('falls back to the socket IP when Cloudflare IP is absent or invalid', () => {
    expect(getClientIp({
      headers: { 'cf-connecting-ip': 'not-an-ip' },
      socket: { remoteAddress: '198.51.100.10' },
    })).toBe('198.51.100.10')
  })
})
