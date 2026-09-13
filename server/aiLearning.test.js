import { describe, expect, it } from 'vitest'
import { recordAiOutcome, summarizeAiOutcomes } from './aiLearning.js'

describe('aiLearning', () => {
  it('resume desempenho por tarefa e provider', () => {
    const records = [recordAiOutcome({ task: 'research', provider: 'gemini', outcome: { success: true } }), recordAiOutcome({ task: 'research', provider: 'gemini', outcome: { success: false } })]
    expect(summarizeAiOutcomes(records)[0].successRate).toBe(0.5)
  })
})
