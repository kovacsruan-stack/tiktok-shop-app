import { describe, expect, it } from 'vitest'
import { normalizeAiResult } from './aiRouter.js'

describe('aiRouter contract', () => {
  it('normaliza provider e usage', () => {
    expect(normalizeAiResult({}, 'gemini')).toMatchObject({ provider: 'gemini', usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 } })
  })
})
