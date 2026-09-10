function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}

export function calculateCampaignScore({ product = {}, opportunityScore, creativeScore, strategy = {} } = {}) {
  const opportunity = opportunityScore?.score ?? product.opportunity ?? 50
  const creative = creativeScore?.score ?? product.creativeScore?.score ?? 50
  const commercialPotential = strategy.commercialPotential ?? product.commercial ?? 50
  const productionRisk = strategy.estimatedDifficulty === 'high' ? 75 : strategy.estimatedDifficulty === 'medium' ? 45 : 20
  const strategyFit = strategy.creativeScore ?? creative
  const score = clamp(opportunity * 0.3 + creative * 0.3 + commercialPotential * 0.2 + (100 - productionRisk) * 0.1 + strategyFit * 0.1)

  return {
    score,
    dimensions: { opportunity, creative, commercialPotential, productionRisk, strategyFit },
    explanation: 'Campaign Score combina oportunidade, criatividade, potencial comercial, risco de producao e aderencia da estrategia. Nao e metrica de performance.',
    isMock: product.source === 'mock' || product.sourceMetadata?.providerStatus === 'mock',
  }
}
