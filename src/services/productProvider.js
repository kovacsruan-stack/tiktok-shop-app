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
const importedProductsStorageKey = 'achados-em-1-min:imported-products'

const productProviders = {
  [productProviderModes.mock]: {
    id: 'saved-product-catalog',
    source: productSources.manual,
    label: 'Catálogo salvo',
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

function readSavedProducts() {
  if (typeof window === 'undefined') return []
  try {
    const stored = JSON.parse(window.localStorage.getItem(importedProductsStorageKey) || '[]')
    return Array.isArray(stored) ? stored.map(normalizeProduct) : []
  } catch {
    return []
  }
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

async function getSavedProducts(options = {}) {
  const products = sortProducts(applyFilters(readSavedProducts(), options))
  return {
    status: productProviderStatuses.ready,
    provider: productProviders[productProviderModes.mock],
    products,
  }
}

async function getTikTokShopProducts() {
  return {
    status: productProviderStatuses.notConnected,
    provider: productProviders[productProviderModes.tiktokShop],
    products: readSavedProducts(),
    error: 'TikTok Shop ainda não conectado. Use o cadastro por link ou manualmente para adicionar produtos ao catálogo.',
  }
}

export async function getProducts(options = {}) {
  if (providerMode === productProviderModes.tiktokShop) {
    return getTikTokShopProducts(options)
  }

  return getSavedProducts(options)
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
    error: product ? '' : 'Produto não encontrado no catálogo salvo.',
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
