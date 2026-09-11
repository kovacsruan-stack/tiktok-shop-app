export const productSources = {
  mock: 'mock',
  manual: 'manual',
  tiktokShop: 'tiktok-shop',
  shopee: 'shopee',
  web: 'web',
}

export const productSourceLabels = {
  [productSources.mock]: 'MOCK',
  [productSources.manual]: 'MANUAL',
  [productSources.tiktokShop]: 'TIKTOK SHOP',
  [productSources.shopee]: 'SHOPEE',
  [productSources.web]: 'WEB',
}

import { calculateOpportunityScore } from './opportunityScore.js'

function toScoreValue(value, fallback = null) {
  return typeof value === 'number' ? value : fallback
}

function recommendationToStatus(recommendation) {
  return {
    'Produce Now': 'Produzir agora',
    Test: 'Testar',
    Observe: 'Observar',
    Ignore: 'Ignorar',
  }[recommendation] || 'Em análise'
}

export function normalizeProduct(rawProduct = {}) {
  const scores = rawProduct.scores || {}
  const aiAnalysis = rawProduct.aiAnalysis || {
    problem: rawProduct.problem || rawProduct.reason || '',
    benefits: rawProduct.benefits || [],
    audience: rawProduct.audience || '',
    demonstrations: rawProduct.demonstrations || [],
    notes: rawProduct.notes || rawProduct.description || '',
  }

  const normalizedProduct = {
    ...rawProduct,
    id: rawProduct.id || '',
    workspaceId: rawProduct.workspaceId || '',
    source: rawProduct.source || productSources.manual,
    sourceLabel: productSourceLabels[rawProduct.source || productSources.manual] || 'MANUAL',
    sourceProductId: rawProduct.sourceProductId || rawProduct.id || '',
    name: rawProduct.name || 'Produto',
    category: rawProduct.category || 'Categoria',
    image: rawProduct.image || rawProduct.images?.[0] || null,
    images: rawProduct.images || [],
    price: rawProduct.price ?? null,
    originalPrice: rawProduct.originalPrice ?? null,
    currency: rawProduct.currency || 'BRL',
    rating: rawProduct.rating ?? null,
    reviewCount: rawProduct.reviewCount ?? null,
    sales: rawProduct.sales ?? null,
    trend: rawProduct.trend || '',
    shopName: rawProduct.shopName || '',
    shopId: rawProduct.shopId || '',
    url: rawProduct.url || rawProduct.link || '',
    sourceMetadata: rawProduct.sourceMetadata || {},
    importedAt: rawProduct.importedAt || rawProduct.sourceMetadata?.importedAt || '',
    updatedAt: rawProduct.updatedAt || new Date().toISOString(),
    aiAnalysis,
    description: rawProduct.description || rawProduct.reason || '',
    reason: rawProduct.reason || rawProduct.description || '',
    status: rawProduct.status || 'Em análise',
    benefits: rawProduct.benefits || aiAnalysis.benefits || [],
    problem: rawProduct.problem || aiAnalysis.problem || '',
    audience: rawProduct.audience || aiAnalysis.audience || '',
    notes: rawProduct.notes || aiAnalysis.notes || '',
    materials: rawProduct.materials || [],
    colors: rawProduct.colors || [],
    size: rawProduct.size || '',
    details: rawProduct.details || [],
    useMoments: rawProduct.useMoments || [],
    demonstrations: rawProduct.demonstrations || aiAnalysis.demonstrations || [],
    relatedContents: rawProduct.relatedContents || [],
    scores: {
      viral: toScoreValue(scores.viral, rawProduct.viral),
      aiVideo: toScoreValue(scores.aiVideo, rawProduct.aiVideo),
      contentDemo: toScoreValue(scores.contentDemo, rawProduct.demo),
      commercial: toScoreValue(scores.commercial, rawProduct.commercial),
      productionCost: toScoreValue(scores.productionCost, rawProduct.cost),
      opportunity: toScoreValue(scores.opportunity, rawProduct.opportunity),
      saturation: toScoreValue(scores.saturation, rawProduct.saturation),
    },
    viral: toScoreValue(scores.viral, rawProduct.viral),
    aiVideo: toScoreValue(scores.aiVideo, rawProduct.aiVideo),
    demo: toScoreValue(scores.contentDemo, rawProduct.demo),
    commercial: toScoreValue(scores.commercial, rawProduct.commercial),
    cost: toScoreValue(scores.productionCost, rawProduct.cost),
    opportunity: toScoreValue(scores.opportunity, rawProduct.opportunity),
    saturation: toScoreValue(scores.saturation, rawProduct.saturation),
  }

  normalizedProduct.opportunityScore = calculateOpportunityScore(normalizedProduct)
  if (rawProduct.opportunityScore?.isAi) {
    normalizedProduct.opportunityScore = rawProduct.opportunityScore
    normalizedProduct.opportunity = rawProduct.opportunityScore.score ?? normalizedProduct.opportunity
    normalizedProduct.research = rawProduct.opportunityScore.research || normalizedProduct.research
  } else {
    normalizedProduct.opportunity = normalizedProduct.opportunityScore.score || normalizedProduct.opportunity
    normalizedProduct.research = normalizedProduct.opportunityScore.research
  }
  normalizedProduct.status = recommendationToStatus(normalizedProduct.opportunityScore.recommendation)
  normalizedProduct.reason = normalizedProduct.research ? String(normalizedProduct.reason || 'Produto analisado pela IA.').replace(/(?:\s*(?:Análise preliminar|Análise por IA \+ pesquisa web|Estimativa local)\.)+$/i, '').trim() : normalizedProduct.reason

  return normalizedProduct
}