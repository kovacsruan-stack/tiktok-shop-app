import { describe, expect, it } from 'vitest'
import { getAdapterProviderAvailability } from './aiRouterAdapter.js'

describe('aiRouterAdapter', () => {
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
})
