import { extractCreativeDNA } from './creativeDNA.js'
import { buildCreativeHypotheses } from './learningEngine.js'

export function recommendCreativeForProduct(contents = [], product = {}) {
  const [bestHypothesis] = buildCreativeHypotheses(contents)
  const bestContent = contents.find(content => extractCreativeDNA(content).format === bestHypothesis?.format)
  const dna = bestContent ? extractCreativeDNA(bestContent) : {}

  return {
    productId: product.id || '',
    format: dna.format || bestHypothesis?.format || '',
    hook: dna.hookType || '',
    framing: dna.framing || '',
    duration: dna.duration || '',
    audio: dna.audio || '',
    model: dna.model || '',
    cta: dna.cta || '',
    reason: bestHypothesis
      ? `Recomendação baseada nos seus conteúdos anteriores: ${bestHypothesis.statement}`
      : 'Ainda não há resultados suficientes para recomendar um padrão.',
    disclaimer: 'Hipótese baseada nos seus dados; não indica causalidade.',
  }
}
