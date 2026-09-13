import { analyzeProductWithGemini } from './geminiProvider.js'

export async function researchProductWithGemini({ apiKey, product, query = '' } = {}) {
  const result = await analyzeProductWithGemini({ apiKey, product, query })
  return { ...result, researchProvider: 'gemini', grounded: Boolean(result.groundingMetadata) }
}
