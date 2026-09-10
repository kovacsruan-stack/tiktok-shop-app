import { normalizeProduct, productSources } from '../src/data/productDomain.js'
import { validateTikTokShopUrl } from '../src/services/productSources/tiktokShopUrl.js'

const requestTimeoutMs = 12000
const maxHtmlLength = 2 * 1024 * 1024

function decodeHtml(value = '') {
  return String(value)
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function readMeta(html, key, attribute = 'property') {
  const pattern = new RegExp(`<meta[^>]+${attribute}=["']${key}["'][^>]+content=["']([^"']*)["'][^>]*>|<meta[^>]+content=["']([^"']*)["'][^>]+${attribute}=["']${key}["'][^>]*>`, 'i')
  const match = html.match(pattern)
  return decodeHtml(match?.[1] || match?.[2] || '').trim()
}

function readJsonLd(html) {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  for (const match of scripts) {
    try {
      const data = JSON.parse(match[1].trim())
      const entries = Array.isArray(data) ? data : data?.['@graph'] || [data]
      const item = entries.find(entry => String(entry?.['@type'] || '').split('/').pop() === 'Product')
      if (item?.['@type'] === 'Product') return item
    } catch {
      continue
    }
  }
  return null
}

function titleFromUrl(url) {
  const slug = url.pathname.split('/').filter(Boolean).find(segment => segment.length > 20 && !/^\d+$/.test(segment)) || ''
  const words = decodeURIComponent(slug)
    .replace(/[()[\],]/g, ' ')
    .replace(/[-_]+/g, ' ')
    .replace(/\b(importad[ao]|original|atacado|promocao|oferta|sem mangas bufantes)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return words ? words.charAt(0).toUpperCase() + words.slice(1) : ''
}

function parseOptionalNumber(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null
  const parsed = Number(String(value).replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function buildPartialProduct(validation, metadata, providerStatus) {
  const jsonLd = metadata.jsonLd || {}
  const offers = Array.isArray(jsonLd.offers) ? jsonLd.offers[0] : jsonLd.offers
  const name = jsonLd.name || metadata.title || titleFromUrl(new URL(validation.url)) || `Produto TikTok Shop ${validation.productId}`
  const price = parseOptionalNumber(offers?.price ?? metadata.price)
  const originalPrice = parseOptionalNumber(offers?.highPrice || jsonLd.priceSpecification?.price || metadata.originalPrice)
  const images = [...new Set([
    ...(Array.isArray(jsonLd.image) ? jsonLd.image : [jsonLd.image]),
    metadata.image,
  ].filter(Boolean))]
  const seller = offers?.seller || jsonLd.brand || {}
  const product = normalizeProduct({
    id: `tiktok-${validation.productId}`,
    name,
    category: jsonLd.category || 'Não identificada',
    price,
    originalPrice,
    currency: offers?.priceCurrency || metadata.currency || 'BRL',
    image: images[0] || null,
    images,
    description: metadata.description || jsonLd.description || '',
    shopName: seller.name || '',
    url: validation.url,
    source: productSources.tiktokShop,
    sourceProductId: validation.productId,
    sourceMetadata: {
      type: productSources.tiktokShop,
      url: validation.url,
      productId: validation.productId,
      country: validation.country,
      pageType: validation.type,
      providerStatus,
      importedAt: new Date().toISOString(),
      affiliateUrl: '',
    },
    status: providerStatus === 'blocked' ? 'Importação limitada' : 'Em análise',
  })

  return product
}

export async function extractTikTokProduct(url, fetchImpl = fetch) {
  const validation = validateTikTokShopUrl(url)
  if (!validation.valid) return { ok: false, error: { code: 'INVALID_TIKTOK_URL', message: validation.error, provider: productSources.tiktokShop, retryable: false } }

  const warnings = []
  let html = ''
  let providerStatus = 'html'
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), requestTimeoutMs)

  try {
    const response = await fetchImpl(validation.url, {
      headers: { Accept: 'text/html,application/xhtml+xml', 'User-Agent': 'AchadosEm1Min/0.9 public-product-import' },
      signal: controller.signal,
      redirect: 'follow',
    })
    html = (await response.text()).slice(0, maxHtmlLength)
    if (!response.ok) {
      providerStatus = response.status === 401 || response.status === 403 || response.status === 429 ? 'blocked' : 'upstream_error'
      warnings.push('A TikTok Shop limitou a leitura automática desta página.')
    }
  } catch (error) {
    providerStatus = error.name === 'AbortError' ? 'timeout' : 'blocked'
    warnings.push('A TikTok Shop limitou a leitura automática desta página.')
  } finally {
    clearTimeout(timeoutId)
  }

  const jsonLd = readJsonLd(html)
  const metadata = {
    title: readMeta(html, 'og:title') || readMeta(html, 'twitter:title', 'name') || readMeta(html, 'title', 'name') || '',
    image: readMeta(html, 'og:image') || readMeta(html, 'twitter:image', 'name') || '',
    description: readMeta(html, 'og:description') || readMeta(html, 'twitter:description', 'name') || '',
    price: readMeta(html, 'product:price:amount') || readMeta(html, 'price', 'name'),
    originalPrice: readMeta(html, 'product:original_price:amount') || readMeta(html, 'price:original', 'name'),
    currency: readMeta(html, 'product:price:currency') || readMeta(html, 'currency', 'name'),
    jsonLd,
  }
  const product = buildPartialProduct(validation, metadata, providerStatus)
  const missingFields = ['price', 'image', 'description'].filter(field => !product[field])
  if (missingFields.length) warnings.push(`Complete manualmente: ${missingFields.join(', ')}.`)
  if (providerStatus !== 'html') warnings.push('Você pode completar os dados manualmente e salvar este produto no Radar.')

  return {
    ok: true,
    product,
    source: product.sourceMetadata,
    warnings: [...new Set(warnings)],
    requiresManual: missingFields.length > 0 || providerStatus !== 'html',
  }
}
