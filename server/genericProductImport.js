import { normalizeProduct, productSources } from '../src/data/productDomain.js'

const timeoutMs = 15000
const maxHtml = 4 * 1024 * 1024

const clean = value => String(value || '')
  .replaceAll('\\/', '/')
  .replaceAll('&amp;', '&')
  .replaceAll('&quot;', '"')
  .replaceAll('&#39;', "'")
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

const absoluteUrl = (value, base) => {
  try {
    const url = new URL(String(value || '').replaceAll('\\/', '/'), base)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function meta(html, key) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const keyMatch = tag.match(/(?:property|name)=["']([^"']+)["']/i)
    const valueMatch = tag.match(/content=["']([^"']*)["']/i)
    if (keyMatch?.[1]?.toLowerCase() === key.toLowerCase() && valueMatch?.[1]) return clean(valueMatch[1])
  }
  return ''
}

function jsonLdProducts(html) {
  const products = []
  for (const script of html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || []) {
    const raw = script.replace(/^.*?>/s, '').replace(/<\/script>.*$/is, '').trim()
    try {
      const parsed = JSON.parse(raw)
      const entries = Array.isArray(parsed) ? parsed : parsed?.['@graph'] || [parsed]
      entries.forEach(item => { if (String(item?.['@type'] || '').toLowerCase().includes('product')) products.push(item) })
    } catch {}
  }
  return products
}

const numberOf = value => {
  if (value === null || value === undefined || String(value).trim() === '') return null
  const normalized = String(value).replace(/[^0-9,.-]/g, '').replace(',', '.')
  const n = Number(normalized)
  return Number.isFinite(n) ? n : null
}

function extractImages(html, pageUrl, json) {
  const images = []
  const add = value => {
    const url = absoluteUrl(value, pageUrl)
    if (!url || /captcha|challenge|verify|loader|sprite|avatar|logo|icon/i.test(url) || images.includes(url)) return
    images.push(url)
  }
  const jsonImages = Array.isArray(json?.image) ? json.image : [json?.image]
  jsonImages.forEach(add)
  add(meta(html, 'og:image'))
  add(meta(html, 'twitter:image'))
  const attrs = html.match(/(?:src|data-src|data-original|data-lazy-src|srcset)=["'][^"']+["']/gi) || []
  attrs.slice(0, 250).forEach(attr => {
    attr.replace(/^[^=]+=["']|["']$/g, '').split(',').forEach(part => add(part.trim().split(/\s+/)[0]))
  })
  return images.slice(0, 12)
}

export async function extractGenericProduct(url, fetchImpl = fetch) {
  let parsed
  try { parsed = new URL(String(url || '').trim()) } catch {
    return { ok: false, error: { code: 'INVALID_PRODUCT_URL', message: 'Cole uma URL válida começando com http:// ou https://.', provider: 'url', retryable: false } }
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) return { ok: false, error: { code: 'INVALID_PRODUCT_URL', message: 'Cole uma URL válida.', provider: 'url', retryable: false } }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let response
  let html = ''
  try {
    response = await fetchImpl(parsed.href, {
      redirect: 'follow', signal: controller.signal,
      headers: { Accept: 'text/html,application/xhtml+xml,application/json', 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36' },
    })
    html = (await response.text()).slice(0, maxHtml)
  } catch (error) {
    return { ok: false, error: { code: 'PRODUCT_FETCH_FAILED', message: error.name === 'AbortError' ? 'A página demorou demais para responder.' : 'Não foi possível ler essa página agora.', provider: 'url', retryable: true } }
  } finally { clearTimeout(timer) }

  const resolvedUrl = response.url || parsed.href
  const json = jsonLdProducts(html)[0] || {}
  const offers = Array.isArray(json.offers) ? json.offers[0] : json.offers || {}
  const images = extractImages(html, resolvedUrl, json)
  const name = clean(json.name || meta(html, 'og:title') || meta(html, 'twitter:title') || documentTitle(html))
  const description = clean(json.description || meta(html, 'og:description') || meta(html, 'description'))
  const price = numberOf(offers.price ?? meta(html, 'product:price:amount') ?? meta(html, 'price'))
  const originalPrice = numberOf(offers.highPrice ?? meta(html, 'product:original_price:amount') ?? meta(html, 'price:original'))
  const category = clean(json.category || meta(html, 'product:category') || meta(html, 'category')) || 'Não identificada'
  const currency = clean(offers.priceCurrency || meta(html, 'product:price:currency') || meta(html, 'currency')) || 'BRL'

  if (!name && !images.length) return { ok: false, error: { code: 'PRODUCT_DATA_NOT_FOUND', message: 'Não consegui identificar dados de produto nessa página. Você pode preencher manualmente.', provider: 'url', retryable: false } }

  const product = normalizeProduct({
    id: `url-${Buffer.from(resolvedUrl).toString('base64url').slice(0, 32)}`,
    name: name || 'Produto importado', category, price, originalPrice, currency,
    image: images[0] || null, images, description, url: resolvedUrl,
    source: productSources.web || 'web', status: 'Em análise',
    reason: description || 'Produto importado a partir dos dados públicos da página.',
    sourceMetadata: {
      type: 'generic-url-import', url: parsed.href, resolvedUrl,
      importedAt: new Date().toISOString(), extractedImageCount: images.length,
      providerStatus: response.ok ? 'html' : 'upstream_error',
      extractedDataFields: ['title', 'description', 'price', 'originalPrice', 'category', 'images'].filter(field => ({
        title: name, description, price, originalPrice,
        category: category !== 'Não identificada' ? category : '', images,
      })[field]),
    },
  })
  const missingFields = ['image', 'description', 'price', 'category'].filter(field => !product[field] || product[field] === 'Não identificada')
  return { ok: true, product, warnings: missingFields.length ? [`Complete manualmente: ${missingFields.join(', ')}.`] : [], requiresManual: missingFields.length > 0 }
}

function documentTitle(html) {
  return clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '')
}
