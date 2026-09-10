const clamp = value => Math.max(0, Math.min(100, Math.round(value)))

export function calculateOpportunityScore(candidate = {}) {
  const viral = Number(candidate.viral ?? candidate.trendSignal ?? 50)
  const aiVideo = Number(candidate.aiVideo ?? candidate.aiVideoScore ?? 50)
  const demo = Number(candidate.demo ?? candidate.demoScore ?? 50)
  const commercial = Number(candidate.commercial ?? candidate.commercialScore ?? 50)
  const productionCost = Number(candidate.productionCost ?? candidate.costScore ?? 50)
  const saturation = Number(candidate.saturation ?? 50)

  const score =
    viral * 0.22 +
    aiVideo * 0.20 +
    demo * 0.18 +
    commercial * 0.18 +
    productionCost * 0.10 +
    (100 - saturation) * 0.12

  return clamp(score)
}

export function classifyOpportunity(score) {
  if (score >= 82) return 'Produzir agora'
  if (score >= 68) return 'Testar'
  if (score >= 52) return 'Observar'
  return 'Ignorar'
}

export function analyzeOpportunity(candidate = {}) {
  const opportunity = calculateOpportunityScore(candidate)
  const status = classifyOpportunity(opportunity)

  return {
    ...candidate,
    opportunity,
    status,
    recommendation:
      status === 'Produzir agora'
        ? 'Alta prioridade para teste de conteúdo.'
        : status === 'Testar'
          ? 'Vale um teste controlado antes de escalar.'
          : status === 'Observar'
            ? 'Acompanhar sinais antes de investir produção.'
            : 'Baixa prioridade neste momento.',
  }
}
