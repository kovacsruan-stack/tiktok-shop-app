import { describe, expect, it } from 'vitest'
import { listProviderSecrets } from './providerSecrets.js'

describe('provider secret listing', () => {
  it('does not require encrypted store when both providers are configured by environment', async () => {
    const previousOpenAi = process.env.OPENAI_API_KEY
    const previousGemini = process.env.GEMINI_API_KEY
    const previousSecret = process.env.PROVIDER_SECRET_KEY
    process.env.OPENAI_API_KEY = 'env-openai-key'
    process.env.GEMINI_API_KEY = 'env-google-key'
    delete process.env.PROVIDER_SECRET_KEY

    try {
      await expect(listProviderSecrets()).resolves.toEqual([
        { id: 'openai', configured: true, updatedAt: null, source: 'environment' },
        { id: 'google', configured: true, updatedAt: null, source: 'environment' },
      ])
    } finally {
      if (previousOpenAi === undefined) delete process.env.OPENAI_API_KEY
      else process.env.OPENAI_API_KEY = previousOpenAi
      if (previousGemini === undefined) delete process.env.GEMINI_API_KEY
      else process.env.GEMINI_API_KEY = previousGemini
      if (previousSecret === undefined) delete process.env.PROVIDER_SECRET_KEY
      else process.env.PROVIDER_SECRET_KEY = previousSecret
    }
  })
})
