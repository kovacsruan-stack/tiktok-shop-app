import { describe, expect, it } from 'vitest'
import { executeWithProviderFallback, isRetryableProviderError } from './providerRouter.js'

describe('server provider router', () => {
  it('falls back only when the operation is retryable', async () => {
    const result = await executeWithProviderFallback({
      providers: ['openai', 'google'],
      execute: async provider => { if (provider === 'openai') throw Object.assign(new Error('quota'), { status: 429 }); return 'ok' },
      shouldFallback: isRetryableProviderError,
    })
    expect(result).toEqual({ provider: 'google', result: 'ok' })
  })

  it('does not classify client errors as retryable', () => {
    expect(isRetryableProviderError({ status: 400 })).toBe(false)
    expect(isRetryableProviderError({ status: 429 })).toBe(true)
    expect(isRetryableProviderError({ status: 503 })).toBe(true)
  })
})
