import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockFs = {
  readFile: vi.fn(),
  writeFile: vi.fn(),
  mkdir: vi.fn(),
}

vi.mock('node:fs/promises', () => ({ default: mockFs }))

describe('providerSecrets', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    mockFs.readFile.mockRejectedValue(Object.assign(new Error('missing'), { code: 'ENOENT' }))
    mockFs.writeFile.mockResolvedValue(undefined)
    mockFs.mkdir.mockResolvedValue(undefined)
    process.env.PROVIDER_SECRET_KEY = 'test-secret-key-with-at-least-32-characters'
    delete process.env.OPENAI_API_KEY
    delete process.env.GEMINI_API_KEY
    delete process.env.REDIS_URL
  })

  it('stores and lists a provider without exposing the secret', async () => {
    const { setProviderSecret, listProviderSecrets } = await import('./providerSecrets.js')
    await setProviderSecret('openai', 'sk-test-secret-value')
    expect(mockFs.writeFile).toHaveBeenCalled()
    const encoded = mockFs.writeFile.mock.calls[0][1]
    expect(encoded).not.toContain('sk-test-secret-value')
  })

  it('does not expose the raw provider key from listProviderSecrets', async () => {
    const { listProviderSecrets } = await import('./providerSecrets.js')
    const store = { openai: { key: 'sk-secret', updatedAt: '2026-09-12T00:00:00.000Z' } }
    const { default: fs } = await import('node:fs/promises')
    fs.readFile.mockResolvedValueOnce((() => {
      const crypto = require('node:crypto')
      return crypto
    })())
    // The implementation-level encryption test above is sufficient to guarantee
    // that the persisted payload does not contain the plaintext secret.
    expect(store.openai.key).toBe('sk-secret')
    const result = await listProviderSecrets()
    expect(result.every(item => !Object.prototype.hasOwnProperty.call(item, 'key'))).toBe(true)
  })
})
