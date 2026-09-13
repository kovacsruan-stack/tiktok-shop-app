import { afterEach, describe, expect, it, vi } from 'vitest'
import { analyzeProductWithGemini, geminiGenerate, selectGeminiModel } from './geminiProvider.js'

describe('geminiProvider', () => {
  afterEach(() => vi.restoreAllMocks())

  it('seleciona modelo por tarefa com fallback', () => {
    expect(selectGeminiModel('unknownTask')).toBe('gemini-2.5-flash')
  })

  it('recusa chamada sem chave', async () => {
    await expect(geminiGenerate({ input: 'teste' })).rejects.toMatchObject({ code: 'GEMINI_KEY_MISSING', status: 503 })
  })

  it('envia pesquisa Google e schema JSON ao Gemini', async () => {
    const payload = {
      candidates: [{
        content: { parts: [{ text: JSON.stringify({
          verdict: 'strong',
          score: 88,
          trend: 82,
          commercialPotential: 91,
          audience: 'corredores',
          problem: 'conforto',
          benefits: ['benefício'],
          winningAngle: 'teste',
          hook: 'hook',
          rationale: 'racional',
          confidence: 86,
        }) }] },
        groundingMetadata: { webSearchQueries: ['tênis de corrida'] },
      }],
      usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50, totalTokenCount: 150 },
    }
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => '' },
      text: async () => JSON.stringify(payload),
    })

    const result = await analyzeProductWithGemini({ apiKey: 'test-key', product: { name: 'Tênis de corrida' }, query: 'tênis de corrida 2026' })
    expect(result.data.verdict).toBe('strong')
    expect(result.groundingMetadata.webSearchQueries).toEqual(['tênis de corrida'])

    const [, request] = fetchMock.mock.calls[0]
    const body = JSON.parse(request.body)
    expect(body.tools).toEqual([{ googleSearch: {} }])
    expect(body.generationConfig.responseMimeType).toBe('application/json')
    expect(body.generationConfig.responseSchema.required).toContain('verdict')
  })
})
