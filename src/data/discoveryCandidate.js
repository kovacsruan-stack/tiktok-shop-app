function buildFallbackOpportunityScore(product = {}) {
  const hasImage = Boolean(product.image || product.images?.[0])
  const hasDescription = Boolean(String(product.description || product.reason || '').trim())
  const hasPrice = product.price !== null && product.price !== undefined && product.price !== ''
  const visual = hasImage ? 72 : 35
  const commercialPotential = hasPrice ? 68 : 48
  const aiVideoFeasibility = hasImage ? 70 : 42
  const trend = product.trend && product.trend !== 'não disponível' ? 60 : 45
  const saturation = 45
  const score = Math.round((trend + visual + aiVideoFeasibility + commercialPotential + (100 - saturation)) / 5)

  return {
    score,
    recommendation: score >= 70 ? 'Boa oportunidade' : 'Observe',
    explanation: hasImage && hasDescription
      ? 'Produto importado com informações suficientes para entrar no radar e receber análise.'
      : 'Produto importado. Complete as informações para melhorar a análise e a recomendação.',
    dimensions: {
      trend: { value: trend, label: 'Trend' },
      visual: { value: visual, label: 'Visual' },
      aiVideoFeasibility: { value: aiVideoFeasibility, label: 'AI Video' },
      commercialPotential: { value: commercialPotential, label: 'Commercial' },
      saturation: { value: saturation, label: 'Saturation' },
    },
  }
}

export function createDiscoveryCandidate(product = {}) {
  const fallbackScore = buildFallbackOpportunityScore(product)
  return {
    id: `candidate-${product.id}`,
    source: product.source || 'manual',
    sourceProductId: product.sourceProductId || product.id || '',
    name: product.name || 'Produto sem nome',
    category: product.category || 'Categoria não informada',
    image: product.image || product.images?.[0] || null,
    url: product.url || '',
    trendSignal: product.trend || 'não disponível',
    sourceMetadata: {
      ...(product.sourceMetadata || {}),
      discoveryStatus: 'candidate',
    },
    product: {
      ...product,
      source: product.source || 'manual',
      sourceLabel: product.sourceLabel || (!product.source || product.source === 'manual' ? 'MANUAL' : product.sourceLabel),
      opportunityScore: product.opportunityScore || fallbackScore,
      opportunity: product.opportunity ?? product.opportunityScore?.score ?? fallbackScore.score,
    },
  }
}

export function createDiscoveryCandidates(products = []) {
  return products.map(createDiscoveryCandidate)
}
