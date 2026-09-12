import { describe, expect, it, vi } from 'vitest'
import dns from 'node:dns/promises'
import { isPrivateOrSpecialAddress, assertSafeExternalUrlResolved } from './externalUrlSecurity.js'

describe('external URL security', () => {
  it('blocks private and special IPv4 ranges', () => {
    expect(isPrivateOrSpecialAddress('10.0.0.1')).toBe(true)
    expect(isPrivateOrSpecialAddress('172.16.0.1')).toBe(true)
    expect(isPrivateOrSpecialAddress('192.168.1.1')).toBe(true)
    expect(isPrivateOrSpecialAddress('169.254.169.254')).toBe(true)
    expect(isPrivateOrSpecialAddress('100.64.0.1')).toBe(true)
    expect(isPrivateOrSpecialAddress('8.8.8.8')).toBe(false)
  })

  it('blocks private IPv6 ranges and IPv4-mapped IPv6 addresses', () => {
    expect(isPrivateOrSpecialAddress('::1')).toBe(true)
    expect(isPrivateOrSpecialAddress('fc00::1')).toBe(true)
    expect(isPrivateOrSpecialAddress('fe80::1')).toBe(true)
    expect(isPrivateOrSpecialAddress('::ffff:127.0.0.1')).toBe(true)
    expect(isPrivateOrSpecialAddress('::ffff:10.0.0.1')).toBe(true)
    expect(isPrivateOrSpecialAddress('2001:4860:4860::8888')).toBe(false)
  })

  it('rejects domains that resolve to private addresses', async () => {
    vi.spyOn(dns, 'lookup').mockResolvedValueOnce([{ address: '192.168.10.10', family: 4 }])
    await expect(assertSafeExternalUrlResolved('https://example.com/image.png')).rejects.toThrow(/rede privada/i)
  })

  it('accepts a domain resolving only to public addresses', async () => {
    vi.spyOn(dns, 'lookup').mockResolvedValueOnce([{ address: '93.184.216.34', family: 4 }])
    await expect(assertSafeExternalUrlResolved('https://example.com/image.png')).resolves.toBeInstanceOf(URL)
  })
})
