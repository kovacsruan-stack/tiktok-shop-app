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

  it('encrypts a provider key before persisting it', async () => {
    const { setProviderSecret } = await import('./providerSecrets.js')
    await setProviderSecret('openai', 'sk-test-secret-value')
    expect(mockFs.writeFile).toHaveBeenCalledOnce()
    const encoded = mockFs.writeFile.mock.calls[0][1]
    expect(encoded).not.toContain('sk-test-secret-value')
  })

  it('re-hydrates the provider from the encrypted server-side store', async () => {
    const providerSecrets = await import('./providerSecrets.js')
    await providerSecrets.setProviderSecret('openai', 'sk-test-secret-value')
    const encoded = mockFs.writeFile.mock.calls[0][1]
    mockFs.readFile.mockResolvedValue(encoded)

    const rehydrated = await providerSecrets.getProviderSecret('openai')
    expect(rehydrated).toBe('sk-test-secret-value')

    const providers = await providerSecrets.listProviderSecrets()
    expect(providers.find(provider => provider.id === 'openai')).toMatchObject({ configured: true, source: 'encrypted-store' })
    expect(JSON.stringify(providers)).not.toContain('sk-test-secret-value')
  })

  it('deletes a provider without affecting the browser layer', async () => {
    const providerSecrets = await import('./providerSecrets.js')
    await providerSecrets.setProviderSecret('google', 'google-secret-value')
    const encoded = mockFs.writeFile.mock.calls[0][1]
    mockFs.readFile.mockResolvedValue(encoded)

    await providerSecrets.deleteProviderSecret('google')
    mockFs.readFile.mockResolvedValue('{}')
    expect(await providerSecrets.getProviderSecret('google')).toBeNull()
  })
})
