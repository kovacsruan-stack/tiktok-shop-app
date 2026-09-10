export function createDiscoveryCandidate(product = {}) {
  return {
    id: `candidate-${product.id}`,
    source: product.source || 'mock',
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
    product,
  }
}

export function createDiscoveryCandidates(products = []) {
  return products.map(createDiscoveryCandidate)
}
