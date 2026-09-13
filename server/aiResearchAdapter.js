import { researchProductWithGemini } from './geminiProductResearch.js'

export async function runProductResearch({ provider = 'gemini', apiKey, product, query = '' } = {}) {
  if (provider !== 'gemini') throw Object.assign(new Error(`Provider de pesquisa não suportado: ${provider}`), { code: 'RESEARCH_PROVIDER_UNSUPPORTED', status: 400 })
  return researchProductWithGemini({ apiKey, product, query })
}
