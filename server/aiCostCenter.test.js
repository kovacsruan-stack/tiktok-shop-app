import { afterEach, describe, expect, it } from 'vitest'
import { assertAiBudget, clearAiUsage, estimateAiCost, recordAiUsage, summarizeAiUsage } from './aiCostCenter.js'

describe('aiCostCenter', () => {
  afterEach(() => clearAiUsage())

  it('estima custo por tokens', () => {
    expect(estimateAiCost('gemini', { inputTokens: 1000, outputTokens: 500 }, {
      gemini: { inputPerMillionTokens: 1, outputPerMillionTokens: 2 },
    })).toBe(0.002)
  })

  it('registra e resume uso por provider e tarefa', () => {
    recordAiUsage({ task: 'productResearch', provider: 'gemini', model: 'gemini-test', usage: { inputTokens: 1000, outputTokens: 500 } })
    recordAiUsage({ task: 'copilot', provider: 'openai', model: 'openai-test', usage: { inputTokens: 2000, outputTokens: 1000 } })
    const summary = summarizeAiUsage()
    expect(summary.requests).toBe(2)
    expect(summary.totalTokens).toBe(4500)
    expect(summary.byProvider.gemini).toBe(0)
    expect(summary.byTask.productResearch).toBe(0)
  })

  it('filtra registros', () => {
    recordAiUsage({ task: 'productResearch', provider: 'gemini', usage: { inputTokens: 10, outputTokens: 5 } })
    recordAiUsage({ task: 'creative', provider: 'gemini', usage: { inputTokens: 20, outputTokens: 5 } })
    expect(summarizeAiUsage({ task: 'productResearch' }).requests).toBe(1)
  })

  it('bloqueia quando o custo estimado excede o limite', () => {
    expect(() => assertAiBudget('gemini', { inputTokens: 1000000, outputTokens: 0 }, {
      maxCost: 0.5,
      rates: { gemini: { inputPerMillionTokens: 1, outputPerMillionTokens: 0 } },
    })).toThrowError(expect.objectContaining({ code: 'AI_COST_LIMIT', status: 429 }))
  })
})
