import { calculateOpportunityScore } from './opportunityScore'
import { buildProductResearch } from './productResearch'

export const discoverySources = {
  mock: {
    id: 'mock',
    name: 'Catálogo de demonstração',
    type: 'mock',
    enabled: true,
  },
  manual: {
    id: 'manual',
    name: 'Importação manual',
    type: 'manual',
    enabled: true,
  },
  tiktokCreativeCenter: {
    id: 'tiktok-creative-center',
    name: 'TikTok Creative Center',
    type: 'public-signal',
    enabled: false,
  },
}

const normalizeNumber = value => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.max(0, Math.min(100, number)) : 50
}

export function normalizeProduct(candidate = {}, source = 'mock') {
  const normalized = {
    id: candidate.id || `${source}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    source,
    sourceProductId: candidate.sourceProductId || candidate.id || null,
    name: candidate.name || 'Produto sem nome',
    category: candidate.category || 'Outros',
    image: candidate.image || '',
    url: candidate.url || '',
    trend: candidate.trend || 'Estável',
    trendSignal: normalizeNumber(candidate.trendSignal ?? candidate.viral),
    viral: normalizeNumber(candidate.viral ?? candidate.trendSignal),
    aiVideo: normalizeNumber(candidate.aiVideo),
    demo: normalizeNumber(candidate.demo),
    commercial: normalizeNumber(candidate.commercial),
    productionCost: normalizeNumber(candidate.productionCost ?? candidate.costScore),
    saturation: normalizeNumber(candidate.saturation),
    reason: candidate.reason || 'Produto ainda precisa de análise contextual.',
    sourceMetadata: candidate.sourceMetadata || {},
  }

  const research = buildProductResearch(normalized)
  const opportunityScore = calculateOpportunityScore(normalized, research)

  return {
    ...normalized,
    research,
    opportunityScore,
    opportunity: opportunityScore.score,
    status: {
      'Produce Now': 'Produzir agora',
      Test: 'Testar',
      Observe: 'Observar',
      Ignore: 'Ignorar',
    }[opportunityScore.recommendation] || 'Em análise',
  }
}

export function discoverProducts({ candidates = [], source = 'mock' } = {}) {
  return candidates
    .filter(Boolean)
    .map(candidate => normalizeProduct(candidate, source))
    .sort((a, b) => b.opportunity - a.opportunity)
}

export function getOpportunityTiers(products = []) {
  return {
    produceNow: products.filter(product => product.status === 'Produzir agora'),
    test: products.filter(product => product.status === 'Testar'),
    observe: products.filter(product => product.status === 'Observar'),
    ignore: products.filter(product => product.status === 'Ignorar'),
  }
}

export function buildDiscoverySnapshot(candidates = [], source = 'mock') {
  const products = discoverProducts({ candidates, source })

  return {
    generatedAt: new Date().toISOString(),
    source,
    total: products.length,
    products,
    tiers: getOpportunityTiers(products),
  }
}
