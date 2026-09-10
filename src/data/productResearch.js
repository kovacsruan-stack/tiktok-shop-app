const clamp = value => Math.max(0, Math.min(100, Math.round(Number(value) || 0)))

const parsePercent = value => {
  const parsed = Number.parseFloat(String(value ?? '').replace(',', '.').replace('%', ''))
  return Number.isFinite(parsed) ? clamp(parsed) : null
}

const unique = values => [...new Set((values || []).filter(Boolean).map(String))]

export function buildProductResearch(product = {}) {
  const trendSignal = parsePercent(product.trendSignal) ?? parsePercent(product.trend) ?? parsePercent(product.viral) ?? 50
  const viral = clamp(product.viral ?? trendSignal)
  const saturation = clamp(product.saturation ?? product.scores?.saturation ?? 50)
  const demonstrations = unique(product.demonstrations || product.aiAnalysis?.demonstrations)
  const useMoments = unique(product.useMoments)
  const benefits = unique(product.benefits || product.aiAnalysis?.benefits)
  const materials = unique(product.materials)
  const details = unique(product.details)
  const description = String(product.description || product.reason || '').trim()
  const problem = String(product.problem || product.aiAnalysis?.problem || '').trim()
  const audience = String(product.audience || product.aiAnalysis?.audience || '').trim()

  const demand = clamp((trendSignal * 0.55) + (Math.min(100, Math.log10(Math.max(1, Number(product.sales) || 0)) * 25) * 0.45))
  const demonstrability = clamp((demonstrations.length * 18) + (useMoments.length * 8) + (description ? 12 : 0))
  const differentiation = clamp((details.length * 8) + (materials.length * 6) + (benefits.length * 7) + (problem ? 15 : 0))
  const videoPotential = clamp((demonstrability * 0.65) + (viral * 0.35))
  const commercial = clamp(product.commercial ?? product.scores?.commercial ?? ((demand * 0.45) + (benefits.length * 8) + (product.price ? 20 : 0)))
  const productionFeasibility = clamp(100 - Number(product.productionCost ?? product.scores?.productionCost ?? 50))

  const research = {
    status: product.source === 'mock' ? 'Estimativa local' : 'Análise preliminar',
    confidence: clamp(35 + (problem ? 12 : 0) + (audience ? 12 : 0) + (benefits.length * 5) + (demonstrations.length * 4)),
    demand,
    trend: trendSignal,
    competition: saturation,
    saturation,
    viral,
    demonstrability,
    videoPotential,
    commercialPotential: commercial,
    productionFeasibility,
    differentiation,
    evidence: {
      problem,
      audience,
      benefits,
      demonstrations,
      useMoments,
      materials,
      details,
      sales: Number(product.sales) || 0,
      rating: Number(product.rating) || 0,
      reviewCount: Number(product.reviewCount) || 0,
    },
    gaps: [
      !problem && 'Definir problema principal',
      !audience && 'Definir público prioritário',
      !demonstrations.length && 'Adicionar demonstrações visuais',
      !benefits.length && 'Mapear benefícios comerciais',
    ].filter(Boolean),
    generatedAt: new Date().toISOString(),
  }

  return research
}

export function buildResearchSummary(product = {}, research = buildProductResearch(product)) {
  const lead = research.demand >= 75 ? 'demanda forte' : research.demand >= 55 ? 'demanda moderada' : 'demanda a validar'
  const content = research.demonstrability >= 75 ? 'ótima demonstrabilidade' : research.demonstrability >= 50 ? 'boa demonstrabilidade' : 'demonstrabilidade limitada'
  const competition = research.saturation >= 70 ? 'saturação alta' : research.saturation >= 45 ? 'saturação moderada' : 'saturação baixa'

  return `${lead}, ${content} e ${competition}.`
}
