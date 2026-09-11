import { afterEach, describe, expect, it } from 'vitest'
import { getProviderSecret } from './providerSecrets.js'

afterEach(() => {
  delete process.env.OPENAI_API_KEY
  delete process.env.GEMINI_API_KEY
})

describe('provider secrets', () => {
  it('prefers the environment key without requiring the encrypted store key', async () => {
    process.env.OPENAI_API_KEY = 'env-openai-key'
    await expect(getProviderSecret('openai')).resolves.toBe('env-openai-key')
  })

  it('prefers the environment key for Google as well', async () => {
    process.env.GEMINI_API_KEY = 'env-google-key'
    await expect(getProviderSecret('google')).resolves.toBe('env-google-key')
  })
})
