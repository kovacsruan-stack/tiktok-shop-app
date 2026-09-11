import { normalizeProduct, productSources } from '../src/data/productDomain.js'

const timeoutMs = 12000
const maxHtml = 4 * 1024 * 1024
const maxCandidates = 12
const sources = {
  tiktok: { domain: 'shop.tiktok.com', source: productSources.tiktokShop },
  shopee: { domain: 'shopee.com.br', source: productSources.shopee || 'shopee' },
  mercadoLivre: { domain: 'mercadolivre.com.br', source: productSources.web || 'web' },
  web: { domain: '', source: productSources.web || 'web' },
}

const blockedImage = [/captcha/i, /challenge/i, /verify/i, /loader/i, /avatar/i, /sprite/i, /logo/i, /icon/i]
const clean = value => String(value || '').replaceAll('\\/', '/').replaceAll('\\u002F', '/').replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const urlOf = (value, base = '') => { try { const url = new URL(clean(value), base || undefined); return ['http:', 'https:'].includes(url.protocol) ? url.href : '' } catch { return '' } }
const numberOf = value => { const normalized = String(value ?? '').replace(/[^0-9,.-]/g, '').replace(',', '.'); const n = Number(normalized); return Number.isFinite(n) ? n : null }
const goodImage = value => { const url = urlOf(value); return Boolean(url && !blockedImage.some(pattern => pattern.test(url)) && (/\.(?:jpg|jpeg|png|webp)(?:[?#]|$)/i.test(url) || /image|img|media|photo|product|cdn|ibyteimg|tiktokcdn|tos-/i.test(url))) }

async function fetchText(url, fetchImpl) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, { redirect: 'follow', signal: controller.signal, headers: { Accept: 'text/html,application/xhtml+xml,application/rss+xml,text/xml', 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36' } })
    return { ok: response.ok, status: response.status, url: response.url || url, text: (await response.text()).slice(0, maxHtml) }
  } finally { clearTimeout(timer) }
}

function meta(html, key) {
  const tags = html.match(/<meta\b[^>]*>/gi) || []
  for (const tag of tags) {
    const keyMatch = tag.match(/(?:property|name)=["']([^"']+)["']/i)
    const valueMatch = tag.match(/content=["']([^"']*)["']/i)
    if (keyMatch?.[1]?.toLowerCase() === key.toLowerCase() && valueMatch?.[1]) return clean(valueMatch[1])
  }
  return ''
}

function jsonLdProducts(html) {
  const products = []
  const scripts = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || []
  for (const script of scripts) {
    const raw = script.replace(/^.*?>/s, '').replace(/<\/script>.*$/is, '').trim()
    try {
      const parsed = JSON.parse(raw)
      const entries = Array.isArray(parsed) ? parsed : parsed?.['@graph'] || [parsed]
      for (const item of entries) if (String(item?.['@type'] || '').toLowerCase().includes('product')) products.push(item)
    } catch {}
  }
  return products
}

function extractProductPage(html, pageUrl, source) {
  const json = jsonLdProducts(html)[0] || {}
  const offers = Array.isArray(json.offers) ? json.offers[0] : json.offers || {}
  const images = []
  const addImage = value => { const url = urlOf(value, pageUrl); if (goodImage(url) && !images.includes(url)) images.push(url) }
  ;(Array.isArray(json.image) ? json.image : [json.image]).forEach(addImage)
  addImage(meta(html, 'og:image')); addImage(meta(html, 'twitter:image'))
  const attrs = html.match(/(?:src|data-src|data-original|data-lazy-src|srcset)=["'][^"']+["']/gi) || []
  attrs.slice(0, 250).forEach(attr => attr.replace(/^[^=]+=["']|["']$/g, '').split(',').forEach(part => addImage(part.trim().split(/\s+/)[0])))
  const title = clean(json.name || meta(html, 'og:title') || meta(html, 'twitter:title'))
  const description = clean(json.description || meta(html, 'og:description'))
  if (!title && !images.length) return null
  const price = numberOf(offers.price ?? meta(html, 'product:price:amount'))
  const rating = numberOf(json.aggregateRating?.ratingValue)
  const reviewCount = numberOf(json.aggregateRating?.reviewCount)
  const product = normalizeProduct({
    id: `${source.source}-${Buffer.from(pageUrl).toString('base64url').slice(0, 42)}`,
    name: title || 'Produto encontrado',
    category: json.category || 'Não identificada', price,
    currency: offers.priceCurrency || meta(html, 'product:price:currency') || 'BRL',
    image: images[0] || null, images: images.slice(0, 8), rating, reviewCount,
    description, url: pageUrl, source: source.source,
    sourceMetadata: { discoveryMethod: 'public-source-page', imageSource: images.length ? 'page' : 'none', imageConfidence: images.length ? 92 : 0, extractedImageCount: images.length, discoveredAt: new Date().toISOString() },
    status: images.length ? 'Imagem encontrada' : 'Sem imagem',
  })
  return product
}

function extractProductLinks(html, baseUrl, source) {
  const found = []; const seen = new Set()
  const links = html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>[\s\S]*?<\/a>/gi) || []
  for (const link of links) {
    const href = link.match(/href=["']([^"']+)["']/i)?.[1]
    const url = urlOf(href, baseUrl)
    if (!url || seen.has(url)) continue
    try {
      const parsed = new URL(url)
      if (source.domain && !parsed.hostname.endsWith(source.domain)) continue
      if (source.domain === 'shop.tiktok.com' && !/\/pdp\//i.test(parsed.pathname)) continue
      if (source.domain === 'shopee.com.br' && !/\/product\//i.test(parsed.pathname)) continue
      if (source.domain === 'mercadolivre.com.br' && !/(MLB-|\/p\/)/i.test(parsed.pathname)) continue
    } catch { continue }
    seen.add(url)
    const title = clean(link.replace(/<[^>]+>/g, ' '))
    found.push({ url, title })
    if (found.length >= maxCandidates) break
  }
  return found
}

function extractSearchLinks(html, baseUrl, source) {
  const found = []
  const anchors = html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>[\s\S]*?<\/a>/gi) || []
  for (const anchor of anchors) {
    const href = anchor.match(/href=["']([^"']+)["']/i)?.[1]
    const url = urlOf(href, baseUrl)
    if (!url) continue
    try { const parsed = new URL(url); if (source.domain && !parsed.hostname.endsWith(source.domain)) continue } catch { continue }
    const title = clean(anchor)
    if (title.length < 8) continue
    found.push({ url, title })
    if (found.length >= maxCandidates) break
  }
  return found
}

async function search(query, source, fetchImpl) {
  const scoped = source.domain ? `site:${source.domain} ${query}` : query
  const endpoints = [
    `https://www.bing.com/search?format=rss&q=${encodeURIComponent(scoped)}&setlang=pt-BR`,
    `https://www.bing.com/search?q=${encodeURIComponent(scoped)}&count=20&setlang=pt-BR`,
    `https://html.duckduckgo.com/html/?q=${encodeURIComponent(scoped)}`,
  ]
  for (const endpoint of endpoints) {
    try {
      const result = await fetchText(endpoint, fetchImpl)
      const links = result.text.includes('<item>') ? [...result.text.matchAll(/<item>[\s\S]*?<\/item>/gi)].map(match => ({ item: match[0] })).map(({ item }) => ({ url: urlOf(item.match(/<link>([^<]+)<\/link>/i)?.[1]), title: clean(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1]) })) : extractSearchLinks(result.text, result.url, source)
      const filtered = links.filter(item => item.url && (!source.domain || new URL(item.url).hostname.endsWith(source.domain)))
      if (filtered.length) return filtered.slice(0, maxCandidates)
    } catch {}
  }
  return []
}

async function imageSearch(query, fetchImpl) {
  try {
    const result = await fetchText(`https://www.bing.com/images/search?q=${encodeURIComponent(query)}&count=12&setlang=pt-BR`, fetchImpl)
    const images = []
    for (const match of result.text.matchAll(/"murl":"(https?:\/\/[^"\\]+)"/gi)) {
      const url = urlOf(match[1].replaceAll('\\\\/', '/'))
      if (goodImage(url) && !images.includes(url)) images.push(url)
      if (images.length >= 6) break
    }
    return images
  } catch { return [] }
}

export async function discoverPublicProducts({ query = '', sources: selected = ['tiktok', 'shopee'], category = 'Todos', limit = 8 } = {}, fetchImpl = fetch) {
  const products = []; const seen = new Set(); const warnings = []
  const sourceIds = selected.filter(id => sources[id]).slice(0, 4)
  const term = `${String(query || 'produtos em alta').trim()}${category && category !== 'Todos' ? ` ${category}` : ''}`
  for (const id of sourceIds) {
    const source = sources[id]
    const results = await search(term, source, fetchImpl)
    for (const result of results) {
      if (seen.has(result.url)) continue
      seen.add(result.url)
      try {
        const page = await fetchText(result.url, fetchImpl)
        const direct = extractProductPage(page.text, page.url, source)
        if (direct?.image) { products.push(direct); if (products.length >= limit) break; continue }
        const links = extractProductLinks(page.text, page.url, source)
        for (const link of links) {
          if (seen.has(link.url)) continue
          seen.add(link.url)
          const productPage = await fetchText(link.url, fetchImpl)
          let product = extractProductPage(productPage.text, productPage.url, source)
          if (!product) continue
          if (!product.image) {
            const images = await imageSearch(product.name || link.title, fetchImpl)
            if (images.length) product = normalizeProduct({ ...product, image: images[0], images, sourceMetadata: { ...product.sourceMetadata, imageSource: 'public-image-search', imageConfidence: 65, extractedImageCount: images.length }, status: 'Imagem encontrada na pesquisa' })
          }
          if (product.image) products.push(product)
          if (products.length >= limit) break
        }
        if (products.length >= limit) break
      } catch {}
    }
    if (products.length >= limit) break
  }
  if (!products.length) warnings.push('Nenhum produto público com imagem confiável foi encontrado. Tente outra busca ou outra fonte.')
  return { products: products.slice(0, limit), warnings, usedAi: false, discoveryMethod: 'public-source-first' }
}
