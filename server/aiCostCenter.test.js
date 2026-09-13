import { describe, expect, it } from 'vitest'
import { estimateAiCost } from './aiCostCenter.js'

describe('aiCostCenter', () => {
  it('estima custo por tokens', () => {
    const result = estimateAiCost({ provider: 'gemini', usage: { inputTokens: 1000000, outputTokens: 500000 }, rates: { gemini: { input: 1, output: 2 } } })
    expect(result.totalTokens).toBe(1500000)
    expect(result.totalUsd).toBe(2)
  })
})
