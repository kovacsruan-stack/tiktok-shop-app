import { describe, expect, it } from 'vitest'
import { getAiProviderOrder, normalizeAiResult, runWithAiFallback, selectAiProvider } from '../server/aiRouter.js'

describe('AI Router', () => {
  it('prioriza o provider configurado pela política', () => {
    expect(selectAiProvider('productResearch', 'medium', {}, { gemini: true, openai: true })).toBe('gemini')
    expect(selectAiProvider('quality', 'medium', {}, { gemini: true, openai: true })).toBe('openai')
  })

  it('usa fallback quando o primeiro provider falha', async () => {
    const result = await runWithAiFallback({
      task: 'creative',
      availableProviders: { gemini: true, openai: true },
      runners: {
        gemini: async () => { throw new Error('Gemini indisponível') },
        openai: async () => ({ data: { ok: true } }),
      },
    })
    expect(result.provider).toBe('openai')
    expect(result.attemptedProviders).toEqual(['gemini', 'openai'])
  })

  it('normaliza resultado sem apagar telemetria', () => {
    expect(normalizeAiResult({ data: { ok: true } }, 'gemini')).toMatchObject({
      provider: 'gemini',
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      requestId: '',
    })
  })

  it('retorna a ordem esperada de providers', () => {
    expect(getAiProviderOrder('productResearch', 'medium', {}, { gemini: true, openai: true })).toEqual(['gemini', 'openai'])
  })
})
