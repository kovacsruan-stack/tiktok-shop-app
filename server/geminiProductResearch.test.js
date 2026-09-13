import { describe, expect, it, vi } from 'vitest'
import { researchProductWithGemini } from './geminiProductResearch.js'

describe('geminiProductResearch', () => {
  it('preserva grounding e identifica Gemini como provider', async () => {
    vi.mock('./geminiProvider.js', () => ({ analyzeProductWithGemini: vi.fn().mockResolvedValue({ data: { score: 90 }, groundingMetadata: { webSearchQueries: ['produto'] } }) }))
    const result = await researchProductWithGemini({ apiKey: 'test', product: { name: 'Produto' } })
    expect(result.researchProvider).toBe('gemini')
    expect(result.grounded).toBe(true)
  })
})
