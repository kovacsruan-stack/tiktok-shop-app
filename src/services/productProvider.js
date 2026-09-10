import { products as mockProducts } from '../data/mockData'
import { normalizeProduct, productSources } from '../data/productDomain'

export const productProviderModes = {
  mock: 'mock',
  tiktokShop: 'tiktok-shop',
}

export const productProviderStatuses = {
  ready: 'ready',
  loading: 'loading',
  notConnected: 'not_connected',
  error: 'error',
}

const providerMode = import.meta.env.VITE_PRODUCT_PROVIDER || productProviderModes.mock

const productProviders = {
  [productProviderModes.mock]: {
    id: 'mock-product-provider',
    source: productSources.mock,
    label: 'Mock',
    status: productProviderStatuses.ready,
  },
  [productProviderModes.tiktokShop]: {
    id: 'tiktok-shop-provider',
    source: productSources.tiktokShop,
    label: 'TikTok Shop',
    status: productProviderStatuses.notConnected,
    endpoints: {
      bestsellers: 'GET /analytics/202511/products/bestselling',
      creatorShopProducts: 'GET /affiliate_creator/202509/shop_products',
    },
  },
}

function sortProducts(items = []) {
  return [...items].sort((first, second) => {
    const secondOpportunity = second.opportunity ?? second.scores?.opportunity ?? 0
    const firstOpportunity = first.opportunity ?? first.scores?.opportunity ?? 0
    return secondOpportunity - firstOpportunity
  })
}

function applyFilters(items = [], options = {}) {
  const category = options.category || 'Todos'
  const query = String(options.query || '').trim().toLowerCase()

  return items.filter(product => {
    const matchesCategory = category === 'Todos' || product.category === category
    const searchText = [
      product.name,
      product.category,
      product.reason,
      product.shopName,
    ].join(' ').toLowerCase()
    const matchesQuery = !query || searchText.includes(query)
    return matchesCategory && matchesQuery
  })
}

async function getMockProducts(options = {}) {
  const normalizedProducts = sortProducts(applyFilters(mockProducts.map(normalizeProduct), options))

  return {
    status: productProviderStatuses.ready,
    provider: productProviders[productProviderModes.mock],
    products: normalizedProducts,
  }
}

async function getTikTokShopProducts() {
  const fallback = await getMockProducts()

  return {
    status: productProviderStatuses.notConnected,
    provider: productProviders[productProviderModes.tiktokShop],
    products: fallback.products,
    error: 'TikTok Shop ainda não conectado. Esta etapa só prepara a interface do provider.',
  }
}

export async function getProducts(options = {}) {
  if (providerMode === productProviderModes.tiktokShop) {
    return getTikTokShopProducts(options)
  }

  return getMockProducts(options)
}

export async function getProduct(productId) {
  if (!productId) {
    return {
      status: productProviderStatuses.error,
      provider: productProviders[providerMode] || productProviders[productProviderModes.mock],
      product: null,
      error: 'Produto não informado.',
    }
  }

  const catalog = await getProducts()
  const product = catalog.products.find(item => item.id === productId) || null

  return {
    ...catalog,
    product,
    error: product ? '' : 'Produto não encontrado no provider atual.',
  }
}

export async function searchProducts(query, options = {}) {
  return getProducts({
    ...options,
    query,
  })
}

export function getProductProviderContext() {
  return productProviders[providerMode] || productProviders[productProviderModes.mock]
}
