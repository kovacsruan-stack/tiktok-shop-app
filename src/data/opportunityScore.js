const scoreDimensions = [
  ['trend', 'Trend'],
  ['visual', 'Visual'],
  ['demonstration', 'Demonstration'],
  ['aiVideoFeasibility', 'AI Video'],
  ['commercialPotential', 'Commercial'],
  ['contentVariety', 'Variety'],
  ['saturation', 'Saturation'],
  ['productionCost', 'Cost'],
]

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}

function trendValue(value) {
  const parsed = Number.parseFloat(String(value || '').replace(',', '.'))
  return Number.isFinite(parsed) ? clamp(parsed + 20) : 50
}

export function calculateOpportunityScore(product = {}) {
  const saturation = clamp(product.saturation ?? product.scores?.saturation ?? 50)
  const productionCost = clamp(product.cost ?? product.scores?.productionCost ?? 50)
  const dimensions = {
    trend: trendValue(product.trend),
    visual: clamp(product.demo ?? product.scores?.contentDemo ?? 50),
    demonstration: clamp(product.demo ?? product.scores?.contentDemo ?? 50),
    aiVideoFeasibility: clamp(product.aiVideo ?? product.scores?.aiVideo ?? 50),
    commercialPotential: clamp(product.commercial ?? product.scores?.commercial ?? 50),
    contentVariety: clamp((product.demonstrations?.length || 1) * 20 + (product.useMoments?.length || 1) * 10),
    saturation: 100 - saturation,
    productionCost: 100 - productionCost,
  }
  const values = Object.values(dimensions)
  const score = clamp(values.reduce((total, value) => total + value, 0) / values.length)
  const recommendation = score >= 80 ? 'Produce Now' : score >= 65 ? 'Test' : score >= 45 ? 'Observe' : 'Ignore'

  return {
    score,
    recommendation,
    dimensions: Object.fromEntries(scoreDimensions.map(([key, label]) => [key, { label, value: dimensions[key] }])),
    explanation: `Score ${score}: ${recommendation}. A decisão combina potencial visual, viabilidade de vídeo, negócio, variedade, saturação e custo estimados.`,
    isMock: product.source === 'mock' || product.sourceMetadata?.providerStatus === 'mock',
  }
}

export function getOpportunityScore(product) {
  return product?.opportunityScore || calculateOpportunityScore(product)
}
