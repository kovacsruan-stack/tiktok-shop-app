import { describe, expect, it } from 'vitest'
import { getAiProviderOrder, selectAiProvider } from './aiRouter.js'

describe('ai integration contracts', () => {
  it('usa Gemini no Product Research quando ambos estão disponíveis', () => {
    expect(selectAiProvider('productResearch', 'medium', {}, { gemini: true, openai: true })).toBe('gemini')
    expect(getAiProviderOrder('productResearch', 'medium', {}, { gemini: true, openai: true })).toEqual(['gemini', 'openai'])
  })

  it('faz fallback para OpenAI quando Gemini não está disponível', () => {
    expect(getAiProviderOrder('productResearch', 'medium', {}, { gemini: false, openai: true })).toEqual(['openai', 'gemini'])
  })

  it('prioriza OpenAI em tarefa de alta complexidade quando disponível', () => {
    expect(selectAiProvider('quality', 'high', {}, { gemini: true, openai: true })).toBe('openai')
  })
})
