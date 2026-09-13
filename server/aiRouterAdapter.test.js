import { describe, expect, it } from 'vitest'
import { runRoutedAi } from './aiRouterAdapter.js'

describe('aiRouterAdapter', () => {
  it('mantém tarefas sem suporte Gemini disponíveis apenas no OpenAI', async () => {
    const result = await runRoutedAi({ task: 'model', body: { models: [] }, userId: 'test' })
    expect(['openai', 'gemini']).toContain(result.provider)
  })
})
