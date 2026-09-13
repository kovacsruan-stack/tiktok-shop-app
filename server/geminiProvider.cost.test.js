import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearAiUsage, summarizeAiUsage } from './aiCostCenter.js'
import { geminiGenerate } from './geminiProvider.js'

describe('geminiProvider cost telemetry', () => {
  afterEach(() => {
    clearAiUsage()
    vi.restoreAllMocks()
  })

  it('registra provider, tarefa, modelo e tokens após chamada bem-sucedida', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'gemini-request-test' },
      text: async () => JSON.stringify({
        candidates: [{ content: { parts: [{ text: 'ok' }] } }],
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 30, totalTokenCount: 150 },
      }),
    })

    await geminiGenerate({ apiKey: 'test-key', model: 'gemini-test', task: 'productResearch', input: 'teste' })
    const summary = summarizeAiUsage()
    expect(summary.requests).toBe(1)
    expect(summary.inputTokens).toBe(120)
    expect(summary.outputTokens).toBe(30)
    expect(summary.totalTokens).toBe(150)
    expect(summary.byProvider.gemini).toBe(0)
    expect(summary.byTask.productResearch).toBe(0)
  })
})
