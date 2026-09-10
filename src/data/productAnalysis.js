import { analyzeOpportunity } from './opportunityScore'

const normalize = value => Math.max(0, Math.min(100, Math.round(Number(value) || 0)))

export function analyzeProduct(product = {}) {
  const analyzed = analyzeOpportunity(product)

  return {
    ...analyzed,
    visualFeasibility: normalize(
      analyzed.aiVideo * 0.45 + analyzed.demo * 0.35 + (100 - analyzed.saturation) * 0.20,
    ),
    contentFeasibility: normalize(
      analyzed.demo * 0.50 + analyzed.aiVideo * 0.30 + analyzed.commercial * 0.20,
    ),
    commercialPotential: normalize(analyzed.commercial),
    saturationRisk: normalize(analyzed.saturation),
    productionRisk: normalize(100 - analyzed.aiVideo),
  }
}

export function analyzeProducts(products = []) {
  return products
    .map(analyzeProduct)
    .sort((a, b) => b.opportunity - a.opportunity)
}
