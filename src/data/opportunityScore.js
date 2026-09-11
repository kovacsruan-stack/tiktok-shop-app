import { buildProductResearch } from './productResearch.js'

const scoreDimensions = [
  ['demand', 'Demanda'],
  ['trend', 'Tendência'],
  ['competition', 'Concorrência'],
  ['viral', 'Potencial viral'],
  ['demonstrability', 'Demonstração'],
  ['aiVideoFeasibility', 'Vídeo IA'],
  ['commercialPotential', 'Comercial'],
  ['differentiation', 'Diferenciação'],
  ['productionFeasibility', 'Produção'],
  ['saturation', 'Saturação'],
]

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}

export function calculateOpportunityScore(product = {}, research = buildProductResearch(product)) {
  const dimensions = {
    demand: clamp(research.demand),
    trend: clamp(research.trend),
    competition: clamp(100 - research.competition),
    viral: clamp(research.viral),
    demonstrability: clamp(research.demonstrability),
    aiVideoFeasibility: clamp(research.videoPotential ?? product.aiVideo ?? 50),
    commercialPotential: clamp(research.commercialPotential),
    differentiation: clamp(research.differentiation),
    productionFeasibility: clamp(research.productionFeasibility),
    saturation: clamp(100 - research.saturation),
  }

  const weights = {
    demand: 0.14,
    trend: 0.12,
    competition: 0.08,
    viral: 0.12,
    demonstrability: 0.13,
    aiVideoFeasibility: 0.12,
    commercialPotential: 0.11,
    differentiation: 0.06,
    productionFeasibility: 0.06,
    saturation: 0.06,
  }

  const score = clamp(Object.entries(dimensions).reduce((total, [key, value]) => total + value * weights[key], 0))
  const recommendation = score >= 80 ? 'Produce Now' : score >= 65 ? 'Test' : score >= 45 ? 'Observe' : 'Ignore'

  return {
    score,
    recommendation,
    dimensions: Object.fromEntries(scoreDimensions.map(([key, label]) => [key, { label, value: dimensions[key] }])),
    explanation: `Score ${score}: ${recommendation}. A decisão combina demanda, tendência, concorrência, potencial viral, demonstrabilidade, vídeo IA, negócio, diferenciação, produção e saturação.`,
    research,
    isMock: product.source === 'mock' || product.sourceMetadata?.providerStatus === 'mock',
  }
}

export function getOpportunityScore(product) {
  return product?.opportunityScore || calculateOpportunityScore(product)
}
