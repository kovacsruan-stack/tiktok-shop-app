export const campaignStatuses = {
  draft: 'DRAFT',
  approved: 'APPROVED',
  published: 'PUBLISHED',
  measuring: 'MEASURING',
  finished: 'FINISHED',
}

export function createCampaign({ product, strategy, concept, imageVersion, videoVersion, copy, metrics = {}, variant = 'A' } = {}) {
  const createdAt = new Date().toISOString()
  return {
    id: `campaign-${product?.id || 'product'}-${createdAt}`,
    productId: product?.id || '',
    strategyId: strategy?.id || '',
    conceptId: concept?.id || '',
    imageVersionId: imageVersion?.id || '',
    videoVersionId: videoVersion?.id || '',
    copyVersionId: copy?.version ? `copy-v${copy.version}` : '',
    caption: copy?.caption || '',
    cta: copy?.cta || '',
    hashtags: copy?.hashtags || [],
    status: campaignStatuses.draft,
    variant,
    createdAt,
    publishedAt: '',
    metrics,
    feedback: null,
  }
}
