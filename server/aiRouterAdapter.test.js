import { beforeEach, describe, expect, it, vi } from 'vitest'

const providerSecrets = vi.hoisted(() => ({
  getProviderSecret: vi.fn(),
}))

const gemini = vi.hoisted(() => ({
  analyzeProductWithGemini: vi.fn(),
  generateContentWithGemini: vi.fn(),
}))

const brain = vi.hoisted(() => ({
  analyzeProductIntelligence: vi.fn(),
  buildAiCreativePlan: vi.fn(),
  selectBestModel: vi.fn(),
  evaluateVisualQuality: vi.fn(),
  generateContentCopy: vi.fn(),
  buildVideoScript: vi.fn(),
  analyzePerformance: vi.fn(),
  runCopilot: vi.fn(),
  runKnowledgeSearch: vi.fn(),
}))

vi.mock('./providerSecrets.js', () => providerSecrets)
vi.mock('./geminiProvider.js', () => gemini)
vi.mock('./aiBrain.js', () => brain)

import { getAdapterProviderAvailability, runRoutedAi } from './aiRouterAdapter.js'
import { getAiCreditBalance, resetAiCreditsForTests } from './aiCredits.js'

describe('aiRouterAdapter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resetAiCreditsForTests()
    providerSecrets.getProviderSecret.mockImplementation(async provider => provider === 'google' ? 'gemini-key' : 'openai-key')
  })

  it('habilita Gemini apenas para tarefas realmente suportadas', () => {
    expect(getAdapterProviderAvailability('productResearch', { geminiKey: 'gemini', openaiKey: 'openai' })).toEqual({ gemini: true, openai: true })
    expect(getAdapterProviderAvailability('creative', { geminiKey: 'gemini', openaiKey: 'openai' })).toEqual({ gemini: true, openai: true })
    expect(getAdapterProviderAvailability('model', { geminiKey: 'gemini', openaiKey: 'openai' })).toEqual({ gemini: false, openai: true })
    expect(getAdapterProviderAvailability('quality', { geminiKey: 'gemini', openaiKey: 'openai' })).toEqual({ gemini: false, openai: true })
  })

  it('não anuncia provider sem chave', () => {
    expect(getAdapterProviderAvailability('productResearch', { geminiKey: '', openaiKey: 'openai' })).toEqual({ gemini: false, openai: true })
    expect(getAdapterProviderAvailability('productResearch', { geminiKey: 'gemini', openaiKey: '' })).toEqual({ gemini: true, openai: false })
    expect(getAdapterProviderAvailability('model', { geminiKey: 'gemini', openaiKey: '' })).toEqual({ gemini: false, openai: false })
  })

  it('faz fallback de Gemini para OpenAI sem cobrar duas vezes', async () => {
    gemini.analyzeProductWithGemini.mockRejectedValueOnce(new Error('Gemini indisponível'))
    brain.analyzeProductIntelligence.mockResolvedValueOnce({ name: 'Produto', score: 0.9 })

    const userId = 'fallback-user'
    const before = getAiCreditBalance(userId)
    const result = await runRoutedAi({ task: 'productResearch', userId, body: { product: { name: 'Produto' } } })

    expect(result.provider).toBe('openai')
    expect(result.attemptedProviders).toEqual(['gemini', 'openai'])
    expect(gemini.analyzeProductWithGemini).toHaveBeenCalledTimes(1)
    expect(brain.analyzeProductIntelligence).toHaveBeenCalledTimes(1)
    expect(getAiCreditBalance(userId)).toBe(before - 2)
  })

  it('devolve os créditos quando todos os providers falham', async () => {
    gemini.analyzeProductWithGemini.mockRejectedValueOnce(new Error('Gemini indisponível'))
    brain.analyzeProductIntelligence.mockRejectedValueOnce(new Error('OpenAI indisponível'))

    const userId = 'failed-user'
    const before = getAiCreditBalance(userId)

    await expect(runRoutedAi({ task: 'productResearch', userId, body: { product: { name: 'Produto' } } })).rejects.toThrow('OpenAI indisponível')
    expect(getAiCreditBalance(userId)).toBe(before)
  })
})
