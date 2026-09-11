const requestTimeoutMs = 12000
const maxHtmlLength = 3 * 1024 * 1024
const maxResults = 12

const blockedImagePatterns = [
  /captcha/i,
  /challenge/i,
  /verify(?:ing)?(?:\/|\?|$)/i,
  /\/loader(?:\/|\?|$)/i,
]

const sourceDomains = {
  tiktok: ['shop.tiktok.com', 'tiktok.com'],
  shopee: ['shopee.com.br', 'shopee.com'],
}

function decodeHtml(value = '') {
  return String(value)
    .replaceAll('\\/', '/')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
}

function isImageUrl(value = '') {
  const url = decodeHtml(value).trim()
  return /^https?:\/\//i.test(url) && !blockedImagePatterns.some(pattern => pattern.test(url))
}

function absoluteUrl(value, baseUrl) {
  try {
    return new URL(decodeHtml(value), baseUrl).toString()
  } catch {
    return ''
  }
}

function readMeta(html, key) {
  const tags = html.match(/<meta\b[^>]*>/gi) || []
  for (const tag of tags) {
    const match = tag.match(/(?:property|name)=["']([^"']+)["'][^>]*content=["']([^"']*)["']/i)
      || tag.match(/content=["']([^"']*)["'][^>]*(?:property|name)=["']([^"']+)["']/i)
    if (!match) continue
    const name = (match[1].includes(':') ? match[1] : match[2]).toLowerCase()
    const content = match[1].includes(':') ? match[2] : match[1]
    if (name === key.toLowerCase()) return decodeHtml(content).trim()
  }
  return ''
}

function readJsonLd(html) {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
  for (const match of scripts) {
    try {
      const parsed = JSON.parse(match[1].trim())
      const entries = Array.isArray(parsed) ? parsed : parsed?.['@graph'] || [parsed]
      const product = entries.find(item => String(item?.['@type'] || '').toLowerCase().includes('product'))
      if (product) return product
    } catch {
      continue
    }
  }
  return null
}

function collectImages(html, baseUrl, jsonLd) {
  const images = []
  const add = value => {
    const url = absoluteUrl(value, baseUrl)
    if (isImageUrl(url) && !images.includes(url)) images.push(url)
  }
  const jsonImages = jsonLd?.image
  if (Array.isArray(jsonImages)) jsonImages.forEach(item => add(typeof item === 'string' ? item : item?.url))
  else if (typeof jsonImages === 'string') add(jsonImages)
  add(readMeta(html, 'og:image'))
  add(readMeta(html, 'twitter:image'))

  const imageAttrs = [...html.matchAll(/<(?:img|source)[^>]+(?:src|srcset|data-src|data-original)=["']([^"']+)["'][^>]*>/gi)]
  for (const match of imageAttrs.slice(0, 150)) {
    const raw = match[1].split(',')[0].trim().split(/\s+/)[0]
    add(raw)
    if (images.length >= 20) break
  }

  const rawUrls = html.match(/https?:\/\/[^"'\s<>]+/gi) || []
  for (const raw of rawUrls.slice(0, 300)) {
    if (/\.(?:jpg|jpeg|png|webp)(?:\?|$)/i.test(raw) || /(?:image|img|product|cdn)/i.test(raw)) add(raw)
    if (images.length >= 20) break
  }
  return images.slice(0, 20)
}

function number(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') return null
  const parsed = Number(value.replace(/[^0-9,.-]/g, '').replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function extractProduct(html, url, source) {
  const jsonLd = readJsonLd(html)
  const offers = Array.isArray(jsonLd?.offers) ? jsonLd.offers[0] : jsonLd?.offers
  const images = collectImages(html, url, jsonLd)
  const title = jsonLd?.name || readMeta(html, 'og:title') || readMeta(html, 'twitter:title')
  const description = jsonLd?.description || readMeta(html, 'og:description') || readMeta(html, 'twitter:description')
  const price = number(offers?.price ?? jsonLd?.price ?? readMeta(html, 'product:price:amount') ?? readMeta(html, 'price'))
  const currency = offers?.priceCurrency || readMeta(html, 'product:price:currency') || 'BRL'

  if (!title && !images.length) return null

  return {
    id: `discovery-${Buffer.from(url).toString('base64url').slice(0, 20)}`,
    name: String(title || 'Produto encontrado').trim(),
    description: String(description || '').trim(),
    price,
    currency,
    image: images[0] || null,
    images,
    url,
    source,
    imageConfidence: images.length ? 'confirmed' : 'missing',
    imageCount: images.length,
    dataConfidence: [title, price, description, images.length ? 'image' : ''].filter(Boolean).length / 4,
  }
}

async function fetchPage(url, fetchImpl = fetch) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs)
  try {
    const response = await fetchImpl(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/json',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
      },
    })
    const html = (await response.text()).slice(0, maxHtmlLength)
    return { html, finalUrl: response.url || url, status: response.status }
  } finally {
    clearTimeout(timeout)
  }
}

function sourceFromUrl(url) {
  const hostname = new URL(url).hostname.toLowerCase()
  if (sourceDomains.tiktok.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))) return 'tiktok-shop'
  if (sourceDomains.shopee.some(domain => hostname === domain || hostname.endsWith(`.${domain}`))) return 'shopee'
  return 'web'
}

function scoreProduct(product) {
  let score = 35
  if (product.imageConfidence === 'confirmed') score += 30
  if (product.price !== null) score += 10
  if (product.description) score += 5
  if (product.imageCount >= 3) score += 5
  if (product.dataConfidence >= 0.75) score += 5
  if (/\b(viral|tend[eê]ncia|oferta|promo[cç][aã]o)\b/i.test(`${product.name} ${product.description}`)) score += 5
  return Math.min(100, score)
}

export function getDiscoverySources() {
  return [
    { id: 'tiktok', label: 'TikTok Shop', mode: 'public-web' },
    { id: 'shopee', label: 'Shopee', mode: 'public-web' },
    { id: 'web', label: 'Web', mode: 'public-web' },
  ]
}

export async function discoverProducts({ urls = [], sources = ['tiktok', 'shopee'], max = 10 } = {}, fetchImpl = fetch) {
  const candidates = []
  const targetUrls = urls.slice(0, 30)

  for (const rawUrl of targetUrls) {
    let url
    try { url = new URL(rawUrl).toString() } catch { continue }
    const source = sourceFromUrl(url)
    const sourceId = source === 'tiktok-shop' ? 'tiktok' : source === 'shopee' ? 'shopee' : 'web'
    if (!sources.includes(sourceId)) continue
    try {
      const page = await fetchPage(url, fetchImpl)
      const product = extractProduct(page.html, page.finalUrl, source)
      if (product) candidates.push({ ...product, score: scoreProduct(product), httpStatus: page.status })
    } catch {
      continue
    }
  }

  const unique = []
  for (const product of candidates.sort((a, b) => (b.imageConfidence === 'confirmed') - (a.imageConfidence === 'confirmed') || b.score - a.score)) {
    if (unique.some(item => item.url === product.url || item.image === product.image)) continue
    unique.push(product)
    if (unique.length >= Math.min(maxResults, max)) break
  }

  return {
    ok: true,
    products: unique,
    total: unique.length,
    imageFirst: true,
    warnings: unique.length ? [] : ['Nenhum produto com dados públicos suficientes foi encontrado.'],
  }
}
