function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}

function tier(score) {
  return score >= 80 ? 'HIGH' : score >= 60 ? 'MEDIUM' : 'LOW'
}

export function calculateCreativeScore(product = {}, analysis = {}) {
  const demonstrations = analysis.demonstrations?.length || product.demonstrations?.length || 1
  const benefits = analysis.benefits?.length || product.benefits?.length || 1
  const dimensions = {
    visualDemonstration: clamp(product.demo ?? 50),
    transformationPotential: clamp(Math.min(100, demonstrations * 22 + (product.demo ?? 50) * 0.35)),
    hookPotential: clamp(product.viral ?? 50),
    movementPotential: clamp(product.aiVideo ?? 50),
    storytellingPotential: clamp(benefits * 18 + (product.demo ?? 50) * 0.5),
    ugcPotential: clamp((product.aiVideo ?? 50) * 0.55 + (product.demo ?? 50) * 0.45),
    productVisibility: clamp((product.demo ?? 50) * 0.7 + (product.commercial ?? 50) * 0.3),
    videoSimplicity: clamp(120 - (product.cost ?? 50)),
    creativeDifferentiation: clamp((product.viral ?? 50) * 0.55 + (100 - (product.saturation ?? 50)) * 0.45),
  }
  const score = clamp(Object.values(dimensions).reduce((total, value) => total + value, 0) / Object.keys(dimensions).length)

  return {
    score,
    tier: tier(score),
    dimensions,
    explanation: `Creative Score ${score}: avalia demonstracao, transformacao, hook, movimento, narrativa, UGC, visibilidade, simplicidade e diferenciacao.`,
    isMock: product.source === 'mock' || product.sourceMetadata?.providerStatus === 'mock',
  }
}

export function getCreativeScore(product, analysis) {
  return product?.creativeScore || calculateCreativeScore(product, analysis)
}
