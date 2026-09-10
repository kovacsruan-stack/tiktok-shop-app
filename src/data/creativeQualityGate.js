function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}

export const qualityGateStates = {
  ready: 'READY',
  review: 'REVIEW',
  blocked: 'BLOCKED',
}

export function evaluateCreativeQualityGate({ product = {}, analysis = {}, strategy = {}, creativeScore } = {}) {
  const dimensions = {
    productVisibility: creativeScore?.dimensions?.productVisibility ?? product.demo ?? 50,
    hookStrength: strategy.hook ? Math.min(100, 55 + (creativeScore?.dimensions?.hookPotential ?? 0) * 0.45) : 35,
    visualDemonstrability: creativeScore?.dimensions?.visualDemonstration ?? product.demo ?? 50,
    retentionPotential: creativeScore?.dimensions?.hookPotential ?? product.viral ?? 50,
    commercialPotential: strategy.commercialPotential ?? product.commercial ?? 50,
    productionFeasibility: creativeScore?.dimensions?.videoSimplicity ?? 50,
    creativeDifferentiation: creativeScore?.dimensions?.creativeDifferentiation ?? 50,
  }
  const score = clamp(Object.values(dimensions).reduce((total, value) => total + value, 0) / Object.keys(dimensions).length)
  const state = score >= 80 ? qualityGateStates.ready : score >= 55 ? qualityGateStates.review : qualityGateStates.blocked
  const weakDimension = Object.entries(dimensions).sort((first, second) => first[1] - second[1])[0]

  return {
    score,
    state,
    dimensions,
    reason: weakDimension ? `Revise ${weakDimension[0]} antes de gastar geracoes.` : 'Ideia pronta para a proxima etapa.',
    canContinue: state !== qualityGateStates.blocked,
    analysisId: analysis.productId || '',
  }
}
