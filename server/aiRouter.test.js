import { describe, expect, it } from 'vitest'
import { getAiProviderOrder, normalizeAiResult, runWithAiFallback, selectAiProvider } from './aiRouter.js'

describe('aiRouter', () => {
  it('prioriza Gemini em pesquisa quando configurado', () => {
    const previousGemini = process.env.GEMINI_API_KEY
    const previousOpenai = process.env.OPENAI_API_KEY
    process.env.GEMINI_API_KEY = 'test'
    process.env.OPENAI_API_KEY = 'test'
    expect(selectAiProvider('productResearch')).toBe('gemini')
    process.env.GEMINI_API_KEY = previousGemini
    process.env.OPENAI_API_KEY = previousOpenai
  })

  it('prioriza OpenAI em tarefas de alta complexidade', () => {
    const previous = process.env.OPENAI_API_KEY
    process.env.OPENAI_API_KEY = 'test'
    expect(selectAiProvider('productResearch', 'high')).toBe('openai')
    process.env.OPENAI_API_KEY = previous
  })

  it('executa fallback quando o primeiro provider falha', async () => {
    const result = await runWithAiFallback({
      task: 'productResearch',
      runners: {
        gemini: async () => { throw new Error('falhou') },
        openai: async () => ({ data: { ok: true }, usage: { totalTokens: 2 } }),
      },
      policy: { productResearch: 'gemini' },
    })
    expect(result.provider).toBe('openai')
    expect(result.attemptedProviders).toEqual(['gemini', 'openai'])
  })

  it('normaliza resultado sem perder uso', () => {
    expect(normalizeAiResult({ data: { ok: true } }, 'gemini')).toMatchObject({ provider: 'gemini', usage: { totalTokens: 0 } })
  })

  it('expõe a ordem dos providers', () => {
    expect(getAiProviderOrder('productResearch', 'medium', { productResearch: 'gemini' })).toHaveLength(2)
  })
})
