import { createUrlProductFallback } from './manualProductSource.js'
import { tiktokShopSource } from './tiktokShopSource.js'

const sources = [tiktokShopSource]

export function getProductSource(url = '') {
  return sources.find(source => source.canHandle(url)) || null
}

export async function importProductFromUrl(url) {
  const normalizedUrl = String(url || '').trim()
  const source = getProductSource(normalizedUrl)

  if (source) return source.importProduct(normalizedUrl)
  if (!normalizedUrl) return { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } }
  if (!normalizedUrl.includes('shop.tiktok.com')) return { ok: false, error: { code: 'UNSUPPORTED_PRODUCT_SOURCE', message: 'Cole um link de produto da TikTok Shop.', provider: 'product-import', retryable: false } }

  try {
    const response = await fetch('/api/product/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: normalizedUrl }),
    })
    const result = await response.json().catch(() => ({}))
    return response.ok ? result : {
      ok: false,
      error: result.error || { code: 'PRODUCT_IMPORT_FAILED', message: 'Não foi possível importar este produto.', provider: 'url', retryable: true },
    }
  } catch {
    return createUrlProductFallback(normalizedUrl)
  }
}

export function getProductSources() {
  return [...sources]
}
