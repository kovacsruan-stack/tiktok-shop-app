import { afterEach, describe, expect, it } from 'vitest'
import { getProviderSecret, listProviderSecrets } from './providerSecrets.js'

afterEach(() => {
  delete process.env.OPENAI_API_KEY
  delete process.env.GEMINI_API_KEY
})

describe('provider secret environment priority', () => {
  it('prefers environment keys without requiring the encrypted store key', async () => {
    process.env.OPENAI_API_KEY = 'env-openai-key'
    process.env.GEMINI_API_KEY = 'env-google-key'

    await expect(getProviderSecret('openai')).resolves.toBe('env-openai-key')
    await expect(getProviderSecret('google')).resolves.toBe('env-google-key')
    await expect(listProviderSecrets()).resolves.toEqual([
      { id: 'openai', configured: true, updatedAt: null, source: 'environment' },
      { id: 'google', configured: true, updatedAt: null, source: 'environment' },
    ])
  })
})
