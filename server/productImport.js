import { normalizeProduct, productSources } from '../src/data/productDomain.js'
import { validateTikTokShopUrl, extractTikTokProductId, detectTikTokShopUrlType } from '../src/services/productSources/tiktokShopUrl.js'

const requestTimeoutMs = 15000
const maxHtmlLength = 4 * 1024 * 1024
const imageUrlPattern = /https?:\/\/[^"'\s<>]+(?:\.(?:jpg|jpeg|png|webp)|(?:image|tos|ibyteimg|tiktokcdn|tiktok).*)/gi
const blockedImagePatterns = [
  /captcha/i,
  /oec-ttweb-captcha/i,
  /\/loader(?:\/|\?|$)/i,
  /challenge/i,
  /verify(?:ing)?(?:\/|\?|$)/i,
]

function isProductImageUrl(value = '') {
  const decoded = decodeHtml(value)
  return /^https?:\/\//i.test(decoded) && !blockedImagePatterns.some(pattern => pattern.test(decoded))
}

function decodeHtml(value = '') {
  return String(value)
    .replaceAll('\\/', '/')
    .replaceAll('\\u002F', '/')
    .replaceAll('\\u0026', '&')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function readMeta(html, key, attributes = ['property', 'name']) {
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)]
  for (const match of metas) {
    const tag = match[0]
    const keyMatch = tag.match(/(?:property|name)=["']([^"']+)["']/i)
    if (!keyMatch || !attributes.includes(keyMatch[0].split('=')[0].toLowerCase()) || keyMatch[1].toLowerCase() !== key.toLowerCase()) continue
    const contentMatch = tag.match(/content=["']([^"']*)["']/i)
    if (contentMatch?.[1]) return decodeHtml(contentMatch[1]).trim()
  }
  return ''
}

function parseJsonScripts(html) {
  const values = []
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  for (const match of scripts) {
    const raw = match[1]?.trim()
    if (!raw || raw.length < 20) continue
    try {
      values.push(JSON.parse(raw))
    } catch {
      const normalized = decodeHtml(raw)
      const start = normalized.indexOf('{')
      const end = normalized.lastIndexOf('}')
      if (start >= 0 && end > start) {
        try {
          values.push(JSON.parse(normalized.slice(start, end + 1)))
        } catch {
          continue
        }
      }
    }
  }
  return values
}

function readJsonLd(html) {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  for (const match of scripts) {
    try {
      const data = JSON.parse(match[1].trim())
      const entries = Array.isArray(data) ? data : data?.['@graph'] || [data]
      const item = entries.find(entry => String(entry?.['@type'] || '').split('/').pop() === 'Product')
      if (item) return item
    } catch {
      continue
    }
  }
  return null
}

function walkObjects(value, callback, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return
  seen.add(value)
  callback(value)
  if (Array.isArray(value)) {
    for (const item of value) walkObjects(item, callback, seen)
    return
  }
  for (const child of Object.values(value)) walkObjects(child, callback, seen)
}

function collectPageProductData(html, jsonLd) {
  const candidates = []
  const jsonScripts = parseJsonScripts(html)
  const addCandidate = value => {
    if (value && typeof value === 'object') candidates.push(value)
  }
  addCandidate(jsonLd)
  jsonScripts.forEach(addCandidate)

  const result = {
    title: '',
    description: '',
    price: null,
    originalPrice: null,
    currency: '',
    category: '',
    shopName: '',
    shopId: '',
    rating: null,
    reviewCount: null,
    sales: null,
    images: [],
    variants: [],
    rawSources: 0,
  }

  const pushImage = value => {
    const decoded = decodeHtml(value)
    if (!isProductImageUrl(decoded)) return
    if (!/tiktok|ibyteimg|tos-|oec-|cdn/i.test(decoded)) return
    if (!result.images.includes(decoded)) result.images.push(decoded)
  }

  const maybeNumber = value => {
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value !== 'string') return null
    const normalized = value.replace(/[^0-9,.-]/g, '').replace(',', '.')
    const parsed = Number(normalized)
    return Number.isFinite(parsed) ? parsed : null
  }

  for (const root of candidates) {
    walkObjects(root, object => {
      result.rawSources += 1
      const lowerKeys = Object.fromEntries(Object.entries(object).map(([key, value]) => [key.toLowerCase(), value]))
      const title = lowerKeys.name || lowerKeys.title || lowerKeys.productname || lowerKeys.product_name
      const description = lowerKeys.description || lowerKeys.productdescription || lowerKeys.product_description
      const price = lowerKeys.price ?? lowerKeys.saleprice ?? lowerKeys.sale_price ?? lowerKeys.minprice ?? lowerKeys.min_price
      const originalPrice = lowerKeys.originalprice ?? lowerKeys.original_price ?? lowerKeys.marketprice ?? lowerKeys.highprice ?? lowerKeys.high_price
      const currency = lowerKeys.currency || lowerKeys.pricecurrency || lowerKeys.price_currency
      const category = lowerKeys.category || lowerKeys.categoryname || lowerKeys.category_name
      const shop = lowerKeys.shopname || lowerKeys.shop_name || lowerKeys.sellername || lowerKeys.seller_name
      const shopId = lowerKeys.shopid || lowerKeys.shop_id || lowerKeys.sellerid || lowerKeys.seller_id
      const rating = lowerKeys.rating || lowerKeys.productrating || lowerKeys.product_rating
      const reviewCount = lowerKeys.reviewcount || lowerKeys.review_count || lowerKeys.reviews || lowerKeys.review
      const sales = lowerKeys.soldcount || lowerKeys.sold_count || lowerKeys.sales || lowerKeys.sold

      if (!result.title && typeof title === 'string' && title.length > 2) result.title = title.trim()
      if (!result.description && typeof description === 'string' && description.length > 10) result.description = description.trim()
      if (result.price === null) result.price = maybeNumber(price)
      if (result.originalPrice === null) result.originalPrice = maybeNumber(originalPrice)
      if (!result.currency && typeof currency === 'string') result.currency = currency.trim()
      if (!result.category && typeof category === 'string') result.category = category.trim()
      if (!result.shopName && typeof shop === 'string') result.shopName = shop.trim()
      if (!result.shopId && (typeof shopId === 'string' || typeof shopId === 'number')) result.shopId = String(shopId)
      if (result.rating === null) result.rating = maybeNumber(rating)
      if (result.reviewCount === null) result.reviewCount = maybeNumber(reviewCount)
      if (result.sales === null) result.sales = maybeNumber(sales)

      const imageValue = lowerKeys.image || lowerKeys.images || lowerKeys.imageurl || lowerKeys.image_url || lowerKeys.thumburl || lowerKeys.thumb_url || lowerKeys.url
      if (Array.isArray(imageValue)) imageValue.forEach(item => pushImage(typeof item === 'string' ? item : item?.url || item?.src || item?.uri))
      else if (typeof imageValue === 'string') pushImage(imageValue)
      else if (imageValue && typeof imageValue === 'object') pushImage(imageValue.url || imageValue.src || imageValue.uri)

      if (Array.isArray(lowerKeys.skus) || Array.isArray(lowerKeys.variants)) {
        const list = lowerKeys.skus || lowerKeys.variants
        if (Array.isArray(list)) result.variants.push(...list.slice(0, 50))
      }
    })
  }

  const htmlImages = html.match(imageUrlPattern) || []
  htmlImages.slice(0, 100).forEach(pushImage)
  return { ...result, images: result.images.slice(0, 20), variants: result.variants.slice(0, 50) }
}

function titleFromUrl(url) {
  const slug = url.pathname.split('/').filter(Boolean).find(segment => segment.length > 20 && !/^\d+$/.test(segment)) || ''
  const words = decodeURIComponent(slug)
    .replace(/[()[\],]/g, ' ')
    .replace(/[-_]+/g, ' ')
    .replace(/\b(importad[ao]|original|atacado|promocao|oferta)\b/gi, ' ')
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
  const fallbackData = metadata.pageData
  const name = jsonLd.name || fallbackData.title || metadata.title || titleFromUrl(new URL(validation.url)) || `Produto TikTok Shop ${validation.productId || 'importado'}`
  const price = parseOptionalNumber(offers?.price ?? fallbackData.price ?? metadata.price)
  const originalPrice = parseOptionalNumber(offers?.highPrice || jsonLd.priceSpecification?.price || fallbackData.originalPrice || metadata.originalPrice)
  const images = [...new Set([
    ...(Array.isArray(jsonLd.image) ? jsonLd.image : [jsonLd.image]),
    ...fallbackData.images,
    metadata.image,
  ].filter(Boolean).filter(isProductImageUrl))]
  const seller = offers?.seller || jsonLd.brand || {}
  const product = normalizeProduct({
    id: `tiktok-${validation.productId || Buffer.from(validation.url).toString('base64url').slice(0, 20)}`,
    name,
    category: jsonLd.category || fallbackData.category || 'Não identificada',
    price,
    originalPrice,
    currency: offers?.priceCurrency || fallbackData.currency || metadata.currency || 'BRL',
    image: images[0] || null,
    images,
    description: fallbackData.description || metadata.description || jsonLd.description || '',
    shopName: seller.name || fallbackData.shopName || '',
    shopId: fallbackData.shopId || '',
    rating: fallbackData.rating,
    reviewCount: fallbackData.reviewCount,
    sales: fallbackData.sales,
    url: validation.url,
    source: productSources.tiktokShop,
    sourceProductId: validation.productId,
    details: fallbackData.variants,
    sourceMetadata: {
      type: productSources.tiktokShop,
      url: validation.url,
      resolvedUrl: metadata.resolvedUrl || validation.url,
      productId: validation.productId,
      country: validation.country,
      pageType: validation.type,
      providerStatus,
      importedAt: new Date().toISOString(),
      extractedImageCount: images.length,
      extractedDataFields: ['title', 'price', 'description', 'images', 'category', 'shop', 'rating', 'reviews', 'sales'].filter(field => {
        const values = {
          title: name,
          price,
          description: fallbackData.description || metadata.description || jsonLd.description,
          images,
          category: jsonLd.category || fallbackData.category,
          shop: seller.name || fallbackData.shopName,
          rating: fallbackData.rating,
          reviews: fallbackData.reviewCount,
          sales: fallbackData.sales,
        }
        return values[field] !== null && values[field] !== undefined && values[field] !== '' && (!Array.isArray(values[field]) || values[field].length)
      }),
      affiliateUrl: '',
    },
    status: providerStatus === 'blocked' ? 'Importação limitada' : 'Em análise',
  })

  return product
}

async function resolveTikTokUrl(validation, fetchImpl) {
  if (validation.type !== 'short') return validation

  try {
    const response = await fetchImpl(validation.url, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/json',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
      },
    })
    const resolvedUrl = response.url || validation.url
    const productId = extractTikTokProductId(resolvedUrl)
    const resolvedType = detectTikTokShopUrlType(resolvedUrl)
    if (resolvedType === 'product' && productId) {
      return {
        ...validation,
        url: resolvedUrl,
        productId,
        country: new URL(resolvedUrl).pathname.split('/').filter(Boolean)[0] || '',
        type: resolvedType,
        originalUrl: validation.url,
      }
    }
    return { ...validation, url: resolvedUrl, originalUrl: validation.url, productId: productId || validation.productId }
  } catch {
    return validation
  }
}

export async function extractTikTokProduct(url, fetchImpl = fetch) {
  const initialValidation = validateTikTokShopUrl(url)
  if (!initialValidation.valid) return { ok: false, error: { code: 'INVALID_TIKTOK_URL', message: initialValidation.error, provider: productSources.tiktokShop, retryable: false } }

  const validation = await resolveTikTokUrl(initialValidation, fetchImpl)
  const warnings = []
  let html = ''
  let providerStatus = 'html'
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), requestTimeoutMs)

  try {
    const response = await fetchImpl(validation.url, {
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/json',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
      },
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
  const pageData = collectPageProductData(html, jsonLd)
  const metadata = {
    title: readMeta(html, 'og:title') || readMeta(html, 'twitter:title') || '',
    image: readMeta(html, 'og:image') || readMeta(html, 'twitter:image') || '',
    description: readMeta(html, 'og:description') || readMeta(html, 'twitter:description') || '',
    price: readMeta(html, 'product:price:amount') || readMeta(html, 'price'),
    originalPrice: readMeta(html, 'product:original_price:amount') || readMeta(html, 'price:original'),
    currency: readMeta(html, 'product:price:currency') || readMeta(html, 'currency'),
    resolvedUrl: validation.url,
    jsonLd,
    pageData,
  }
  const product = buildPartialProduct(validation, metadata, providerStatus)
  const missingFields = ['price', 'image', 'description'].filter(field => !product[field])
  if (!product.images?.length) warnings.push('Nenhuma imagem do produto foi encontrada na resposta da TikTok Shop. O campo de imagem ficará disponível para preenchimento manual.')
  if (missingFields.length) warnings.push(`Complete manualmente: ${missingFields.join(', ')}.`)
  if (providerStatus !== 'html') warnings.push('A página bloqueou parte da leitura. Os dados disponíveis foram aproveitados e os campos ausentes ficam editáveis.')

  return {
    ok: true,
    product,
    source: product.sourceMetadata,
    warnings: [...new Set(warnings)],
    requiresManual: missingFields.length > 0 || providerStatus !== 'html',
  }
}
