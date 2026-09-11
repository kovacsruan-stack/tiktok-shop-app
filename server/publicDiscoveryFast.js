import { normalizeProduct, productSources } from '../src/data/productDomain.js'

const timeoutMs = 6000
const maxHtml = 2 * 1024 * 1024
const maxCandidatesPerSource = 6

const sourceDefinitions = {
  tiktok: { label: 'TikTok Shop', domain: 'shop.tiktok.com', source: productSources.tiktokShop },
  shopee: { label: 'Shopee', domain: 'shopee.com.br', source: productSources.shopee },
  mercadoLivre: { label: 'Mercado Livre', domain: 'mercadolivre.com.br', source: productSources.web },
  web: { label: 'Web', domain: '', source: productSources.web },
}

const blockedImage = /captcha|challenge|verify|loader|sprite|avatar|logo|icon/i
const decode = value => String(value || '').replaceAll('\\/', '/').replaceAll('\\u002F', '/').replaceAll('\\u0026', '&').replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").trim()
const clean = value => decode(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

function absoluteUrl(value, base = '') {
  try {
    const url = new URL(decode(value), base || undefined)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function parseNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const raw = String(value ?? '').replace(/[^0-9,.-]/g, '')
  if (!raw) return null
  const comma = raw.lastIndexOf(',')
  const dot = raw.lastIndexOf('.')
  const normalized = comma > dot ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/,/g, '')
  const number = Number(normalized)
  return Number.isFinite(number) ? number : null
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
    try {
      const raw = script.replace(/^.*?>/s, '').replace(/<\/script>.*$/is, '').trim()
      const parsed = JSON.parse(raw)
      const entries = Array.isArray(parsed) ? parsed : parsed?.['@graph'] || [parsed]
      for (const item of entries) if (String(item?.['@type'] || '').toLowerCase().includes('product')) products.push(item)
    } catch {}
  }
  return products
}

function goodImage(value, baseUrl) {
  const url = absoluteUrl(value, baseUrl)
  return Boolean(url && !blockedImage.test(url) && !url.startsWith('data:'))
}

function extractImages(html, pageUrl, json) {
  const images = []
  const add = value => {
    const url = absoluteUrl(value, pageUrl)
    if (!goodImage(url, pageUrl) || images.includes(url)) return
    images.push(url)
  }
  const jsonImages = Array.isArray(json?.image) ? json.image : [json?.image]
  jsonImages.forEach(add)
  add(meta(html, 'og:image'))
  add(meta(html, 'twitter:image'))
  const attrs = html.match(/(?:src|data-src|data-original|data-lazy-src|data-image|srcset)=["'][^"']+["']/gi) || []
  for (const attr of attrs.slice(0, 180)) {
    const raw = attr.replace(/^[^=]+=["']|["']$/g, '')
    raw.split(',').forEach(part => add(part.trim().split(/\s+/)[0]))
    if (images.length >= 8) break
  }
  return images.slice(0, 8)
}

function extractPrice(html, json, offers) {
  const direct = offers?.price ?? offers?.lowPrice ?? json?.price
  const parsedDirect = parseNumber(direct)
  if (parsedDirect !== null && parsedDirect > 0) return parsedDirect
  const metaPrice = meta(html, 'product:price:amount') || meta(html, 'product:price') || meta(html, 'price')
  const parsedMeta = parseNumber(metaPrice)
  if (parsedMeta !== null && parsedMeta > 0) return parsedMeta
  const pricePatterns = [
    /R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{2})?)/i,
    /"price"\s*:\s*["']?([0-9]+(?:[.,][0-9]{1,2})?)/i,
    /"salePrice"\s*:\s*["']?([0-9]+(?:[.,][0-9]{1,2})?)/i,
  ]
  for (const pattern of pricePatterns) {
    const match = html.match(pattern)
    const value = parseNumber(match?.[1])
    if (value !== null && value > 0) return value
  }
  return null
}

function extractProduct(html, pageUrl, source) {
  const json = jsonLdProducts(html)[0] || {}
  const offers = Array.isArray(json.offers) ? json.offers[0] : json.offers || {}
  const images = extractImages(html, pageUrl, json)
  const name = clean(json.name || meta(html, 'og:title') || meta(html, 'twitter:title') || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1])
  if (!name && !images.length) return null
  const description = clean(json.description || meta(html, 'og:description') || meta(html, 'description'))
  const price = extractPrice(html, json, offers)
  const currency = clean(offers.priceCurrency || meta(html, 'product:price:currency') || 'BRL') || 'BRL'
  const rating = parseNumber(json.aggregateRating?.ratingValue)
  const reviewCount = parseNumber(json.aggregateRating?.reviewCount)
  return normalizeProduct({
    id: `${source.source}-${Buffer.from(pageUrl).toString('base64url').slice(0, 40)}`,
    name: name || 'Produto encontrado', category: clean(json.category) || 'Não identificada', price, currency,
    image: images[0] || null, images, rating, reviewCount, description, url: pageUrl, source: source.source,
    sourceMetadata: { discoveryMethod: 'fast-public-page', imageSource: images.length ? 'page' : 'none', imageConfidence: images.length ? 94 : 0, extractedImageCount: images.length, discoveredAt: new Date().toISOString() },
    status: images.length ? 'Imagem encontrada' : 'Sem imagem',
  })
}

async function fetchText(url, fetchImpl) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, { redirect: 'follow', signal: controller.signal, headers: { Accept: 'text/html,application/xhtml+xml,application/rss+xml,text/xml', 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36' } })
    return { ok: response.ok, status: response.status, url: response.url || url, text: (await response.text()).slice(0, maxHtml) }
  } finally { clearTimeout(timer) }
}

function validForSource(url, source) {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return !source.domain || host === source.domain || host.endsWith(`.${source.domain}`)
  } catch { return false }
}

function extractSearchLinks(html, baseUrl, source) {
  const links = []
  const seen = new Set()
  const anchors = html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>[\s\S]*?<\/a>/gi) || []
  for (const anchor of anchors) {
    const href = anchor.match(/href=["']([^"']+)["']/i)?.[1]
    const url = absoluteUrl(href, baseUrl)
    if (!url || seen.has(url) || /bing\.com|microsoft\.com|duckduckgo\.com/i.test(new URL(url).hostname)) continue
    if (!validForSource(url, source)) continue
    if (source.domain === 'shop.tiktok.com' && !/\/pdp\//i.test(new URL(url).pathname)) continue
    if (source.domain === 'shopee.com.br' && !/\/product\//i.test(new URL(url).pathname)) continue
    if (source.domain === 'mercadolivre.com.br' && !/(MLB-|\/p\/)/i.test(new URL(url).pathname)) continue
    const title = clean(anchor)
    if (title.length < 6) continue
    seen.add(url); links.push({ url, title })
    if (links.length >= maxCandidatesPerSource) break
  }
  return links
}

async function searchSource(query, source, fetchImpl) {
  const scoped = source.domain ? `site:${source.domain} ${query}` : query
  const endpoint = `https://www.bing.com/search?format=rss&q=${encodeURIComponent(scoped)}&count=12&setlang=pt-BR`
  try {
    const result = await fetchText(endpoint, fetchImpl)
    const rssItems = result.text.match(/<item>[\s\S]*?<\/item>/gi) || []
    const rss = rssItems.map(item => ({ url: absoluteUrl(item.match(/<link>([^<]+)<\/link>/i)?.[1]), title: clean(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1]) })).filter(item => item.url && item.title && validForSource(item.url, source))
    if (rss.length) return rss.slice(0, maxCandidatesPerSource)
  } catch {}
  try {
    const result = await fetchText(`https://www.bing.com/search?q=${encodeURIComponent(scoped)}&count=12&setlang=pt-BR`, fetchImpl)
    return extractSearchLinks(result.text, result.url, source)
  } catch { return [] }
}

export async function discoverPublicProducts({ query = '', sources: selected = ['tiktok', 'shopee'], category = 'Todos', limit = 8 } = {}, fetchImpl = fetch) {
  const sourceIds = (selected || []).filter(id => sourceDefinitions[id]).slice(0, 4)
  const term = `${String(query || 'produtos em alta').trim()}${category && category !== 'Todos' ? ` ${category}` : ''}`
  const sourceResults = await Promise.all(sourceIds.map(id => searchSource(term, sourceDefinitions[id], fetchImpl)))
  const candidates = []
  const seen = new Set()
  sourceResults.flat().forEach(item => { if (item.url && !seen.has(item.url)) { seen.add(item.url); candidates.push(item) } })

  const pages = await Promise.all(candidates.slice(0, Math.max(limit * 2, 8)).map(async candidate => {
    try { return { candidate, page: await fetchText(candidate.url, fetchImpl) } } catch { return null }
  }))

  const products = []
  const productKeys = new Set()
  for (const item of pages) {
    if (!item?.page?.text) continue
    const source = sourceIds.map(id => sourceDefinitions[id]).find(def => validForSource(item.page.url, def)) || sourceDefinitions.web
    const product = extractProduct(item.page.text, item.page.url, source)
    if (!product?.image) continue
    const key = product.name.toLowerCase()
    if (productKeys.has(key)) continue
    productKeys.add(key)
    products.push(product)
    if (products.length >= limit) break
  }

  const warnings = products.length ? [] : ['Nenhum produto com imagem e dados suficientes foi encontrado. Tente uma busca mais específica.']
  return { products, warnings, usedAi: false, discoveryMethod: 'fast-public-source-first' }
}
