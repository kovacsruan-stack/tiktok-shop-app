import { createUrlProductFallback } from './manualProductSource.js'
import { tiktokShopSource } from './tiktokShopSource.js'

const sources = [tiktokShopSource]

export function getProductSource(url = '') {
  return sources.find(source => source.canHandle(url)) || null
}

export async function importProductFromUrl(url) {
  const normalizedUrl = String(url || '').trim()
  const source = getProductSource(normalizedUrl)

  if (!source) {
    return createUrlProductFallback(normalizedUrl)
  }

  return source.importProduct(normalizedUrl)
}

export function getProductSources() {
  return [...sources]
}
