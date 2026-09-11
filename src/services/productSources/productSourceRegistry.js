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

  if (!normalizedUrl) return createUrlProductFallback(normalizedUrl)

  try {
    const response = await fetch('/api/product/import-url', {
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
