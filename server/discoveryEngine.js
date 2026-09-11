import { normalizeProduct, productSources } from '../src/data/productDomain.js'
import { getProviderSecret } from './providerSecrets.js'

const requestTimeoutMs = 12000
const maxHtmlLength = 3 * 1024 * 1024
const maxCandidates = 8
const sourceDefinitions = {
  tiktok: { label: 'TikTok Shop', domain: 'shop.tiktok.com', source: productSources.tiktokShop },
  shopee: { label: 'Shopee', domain: 'shopee.com.br', source: productSources.shopee || 'shopee' },
  mercadoLivre: { label: 'Mercado Livre', domain: 'mercadolivre.com.br', source: productSources.web || 'web' },
  web: { label: 'Web', domain: '', source: productSources.web || 'web' },
}

const blockedImagePatterns = [/captcha/i, /challenge/i, /verify/i, /loader/i, /logo/i, /avatar/i, /icon/i, /sprite/i]
const decodeHtml = value => String(value || '').replaceAll('\\/', '/').replaceAll('\\u002F', '/').replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&#x2F;', '/')
function cleanText(value = '') { return decodeHtml(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }
function safeUrl(value, base = '') { try { const url = new URL(decodeHtml(value), base || undefined); return ['http:', 'https:'].includes(url.protocol) ? url.href : '' } catch { return '' } }
function isProductImageUrl(value = '') { const url = safeUrl(value); if (!url || blockedImagePatterns.some(pattern => pattern.test(url))) return false; return /\.(?:jpg|jpeg|png|webp)(?:[?#]|$)/i.test(url) || /image|img|media|photo|product|cdn/i.test(url) }
function readMeta(html, key) { const tags = html.match(/<meta\b[^>]*>/gi) || []; for (const tag of tags) { const keyMatch = tag.match(/(?:property|name)=["']([^"']+)["']/i); const contentMatch = tag.match(/content=["']([^"']*)["']/i); if (keyMatch?.[1]?.toLowerCase() === key.toLowerCase() && contentMatch?.[1]) return cleanText(contentMatch[1]) } return '' }
function readJsonLdProducts(html) {
  const values = []
  const scripts = html.split('<script').filter(chunk => /type=["']application\/ld\+json["']/i.test(chunk))
  for (const chunk of scripts) {
    const start = chunk.indexOf('>')
    const end = chunk.toLowerCase().indexOf('</script>')
    if (start < 0 || end <= start) continue
    try {
      const data = JSON.parse(chunk.slice(start + 1, end).trim())
      const entries = Array.isArray(data) ? data : data?.['@graph'] || [data]
      entries.forEach(item => { if (String(item?.['@type'] || '').toLowerCase().includes('product')) values.push(item) })
    } catch { continue }
  }
  return values
}
function readNumber(value) { const normalized = String(value ?? '').replace(/[^0-9,.-]/g, '').replace(',', '.'); const number = Number(normalized); return Number.isFinite(number) ? number : null }

function extractPage(html, pageUrl, sourceDefinition) {
  const jsonLd = readJsonLdProducts(html)[0] || {}
  const offers = Array.isArray(jsonLd.offers) ? jsonLd.offers[0] : jsonLd.offers || {}
  const imageCandidates = []
  const pushImage = value => { const url = safeUrl(value, pageUrl); if (isProductImageUrl(url) && !imageCandidates.includes(url)) imageCandidates.push(url) }
  ;(Array.isArray(jsonLd.image) ? jsonLd.image : [jsonLd.image]).forEach(pushImage)
  pushImage(readMeta(html, 'og:image')); pushImage(readMeta(html, 'twitter:image'))
  const imageAttributes = html.match(/(?:src|data-src|data-original|data-lazy-src|srcset)=["'][^"']+["']/gi) || []
  imageAttributes.slice(0, 160).forEach(attribute => {
    const raw = attribute.replace(/^[^=]+=["']|["']$/g, '')
    raw.split(',').map(item => item.trim().split(/\s+/)[0]).forEach(pushImage)
  })
  const title = cleanText(jsonLd.name || readMeta(html, 'og:title') || readMeta(html, 'twitter:title'))
  const description = cleanText(jsonLd.description || readMeta(html, 'og:description'))
  const price = readNumber(offers.price || readMeta(html, 'product:price:amount'))
  const currency = offers.priceCurrency || readMeta(html, 'product:price:currency') || 'BRL'
  const rating = readNumber(jsonLd.aggregateRating?.ratingValue)
  const reviewCount = readNumber(jsonLd.aggregateRating?.reviewCount)
  const brand = typeof jsonLd.brand === 'object' ? jsonLd.brand?.name : jsonLd.brand
  if (!title && !imageCandidates.length) return null
  return normalizeProduct({ id: `${sourceDefinition.source}-${Buffer.from(pageUrl).toString('base64url').slice(0, 36)}`, name: title || 'Produto encontrado', category: jsonLd.category || 'Não identificada', image: imageCandidates[0] || null, images: imageCandidates.slice(0, 8), price, currency, rating, reviewCount, description, url: pageUrl, source: sourceDefinition.source, sourceMetadata: { discoveryMethod: 'public-web', imageSource: imageCandidates.length ? 'page-metadata-or-dom' : 'none', imageConfidence: imageCandidates.length ? 90 : 0, extractedImageCount: imageCandidates.length, brand: brand || '', discoveredAt: new Date().toISOString() }, status: imageCandidates.length ? 'Imagem encontrada' : 'Sem imagem' })
}

function extractSearchResults(html, baseUrl, sourceDefinition) {
  const results = []; const seen = new Set(); const anchors = html.match(/<a\b[^>]*href=["'][^"']+["'][^>]*>[\s\S]*?<\/a>/gi) || []
  for (const anchor of anchors) {
    const hrefMatch = anchor.match(/href=["']([^"']+)["']/i)
    if (!hrefMatch) continue
    const url = safeUrl(hrefMatch[1], baseUrl)
    if (!url || seen.has(url)) continue
    let parsed
    try { parsed = new URL(url) } catch { continue }
    if (sourceDefinition.domain && !parsed.hostname.endsWith(sourceDefinition.domain)) continue
    if (/bing\.com|microsoft\.com|duckduckgo\.com/i.test(parsed.hostname)) continue
    const title = cleanText(anchor.replace(/<[^>]+>/g, ' '))
    if (title.length < 8) continue
    seen.add(url); results.push({ url, title })
    if (results.length >= maxCandidates) break
  }
  return results
}

function extractBingRssResults(xml, sourceDefinition) {
  const results = []
  const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || []
  for (const item of items) {
    const link = item.match(/<link>([^<]+)<\/link>/i)?.[1]
    const title = cleanText(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '')
    const url = safeUrl(link)
    if (!url || !title) continue
    let parsed
    try { parsed = new URL(url) } catch { continue }
    if (sourceDefinition.domain && !parsed.hostname.endsWith(sourceDefinition.domain)) continue
    results.push({ url, title })
    if (results.length >= maxCandidates) break
  }
  return results
}

async function fetchText(url, fetchImpl, accept = 'text/html,application/xhtml+xml') {
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), requestTimeoutMs)
  try { return await fetchImpl(url, { redirect: 'follow', signal: controller.signal, headers: { Accept: accept, 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36' } }).then(async response => ({ ok: response.ok, url: response.url || url, text: (await response.text()).slice(0, maxHtmlLength), status: response.status })) } finally { clearTimeout(timeout) }
}

async function searchBing(query, sourceDefinition, fetchImpl) {
  const sourceQuery = sourceDefinition.domain ? `site:${sourceDefinition.domain} ${query}` : query
  try {
    const rss = await fetchText(`https://www.bing.com/search?format=rss&q=${encodeURIComponent(sourceQuery)}&setlang=pt-BR`, fetchImpl, 'application/rss+xml,text/xml,text/html')
    const rssResults = extractBingRssResults(rss.text, sourceDefinition)
    if (rssResults.length) return rssResults
  } catch {}
  try {
    const result = await fetchText(`https://www.bing.com/search?q=${encodeURIComponent(sourceQuery)}&count=10&setlang=pt-BR`, fetchImpl)
    return extractSearchResults(result.text, result.url, sourceDefinition)
  } catch { return [] }
}

async function searchDuckDuckGo(query, sourceDefinition, fetchImpl) {
  const sourceQuery = sourceDefinition.domain ? `site:${sourceDefinition.domain} ${query}` : query
  try {
    const result = await fetchText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(sourceQuery)}`, fetchImpl)
    const results = []; const seen = new Set(); const links = result.text.match(/<a[^>]+class=["'][^"']*result__a[^"']*["'][^>]*href=["'][^"']+["'][^>]*>[\s\S]*?<\/a>/gi) || []
    for (const link of links) {
      const href = link.match(/href=["']([^"']+)["']/i)?.[1]
      const title = cleanText(link.replace(/<[^>]+>/g, ' '))
      const url = safeUrl(href)
      if (!url || !title) continue
      let parsed
      try { parsed = new URL(url) } catch { continue }
      if (sourceDefinition.domain && !parsed.hostname.endsWith(sourceDefinition.domain)) continue
      if (seen.has(url)) continue
      seen.add(url); results.push({ url, title })
      if (results.length >= maxCandidates) break
    }
    return results
  } catch { return [] }
}

async function searchWeb(query, sourceDefinition, fetchImpl) {
  const bingResults = await searchBing(query, sourceDefinition, fetchImpl)
  if (bingResults.length) return bingResults
  return searchDuckDuckGo(query, sourceDefinition, fetchImpl)
}

async function searchImages(query, fetchImpl) {
  try {
    const result = await fetchText(`https://www.bing.com/images/search?q=${encodeURIComponent(query)}&first=1&count=12&setlang=pt-BR`, fetchImpl)
    const images = []
    const regex = /"murl":"(https?:\/\/[^"\\]+)"/gi
    for (const match of result.text.matchAll(regex)) {
      const imageUrl = safeUrl(match[1].replaceAll('\\\\/', '/'))
      if (isProductImageUrl(imageUrl) && !images.includes(imageUrl)) images.push(imageUrl)
      if (images.length >= 6) break
    }
    return images
  } catch { return [] }
}

function enrichWithoutImage(product, fallbackImages) { if (product.image || !fallbackImages.length) return product; return normalizeProduct({ ...product, image: fallbackImages[0], images: fallbackImages, sourceMetadata: { ...product.sourceMetadata, imageSource: 'public-image-search', imageConfidence: 65, extractedImageCount: fallbackImages.length }, status: 'Imagem encontrada na pesquisa' }) }
function buildDiscoveryQueries(query, sourceDefinition, category) { const normalized = String(query || '').trim() || 'produtos em alta para vender'; const suffix = category && category !== 'Todos' ? ` ${category}` : ''; return [`${normalized}${suffix}`, `${normalized}${suffix} produto promoção`].slice(0, sourceDefinition.domain ? 2 : 1) }
function extractResponseText(payload) { if (typeof payload?.output_text === 'string') return payload.output_text; return (payload?.output || []).flatMap(item => item?.content || []).map(item => item?.text || '').filter(Boolean).join('\n') }

async function applyAiAnalysis(products) {
  const apiKey = await getProviderSecret('openai').catch(() => '') || process.env.OPENAI_API_KEY || ''
  if (!apiKey || !products.length) return { products, used: false }
  const input = products.map((product, index) => ({ index, name: product.name, description: product.description, price: product.price, rating: product.rating, reviews: product.reviewCount, source: product.sourceLabel, imageConfidence: product.sourceMetadata?.imageConfidence || 0 }))
  const prompt = `Analise estes candidatos de ecommerce para criação de conteúdo curto. A imagem é prioridade absoluta: nunca recomende remover ou alterar a imagem encontrada. Retorne APENAS JSON válido com um array "items". Para cada índice, produza problem, audience, benefits (array), demonstrations (array), trendSignal (0-100), viral (0-100), commercial (0-100), saturation (0-100) e reason. Não invente vendas ou avaliações que não estejam nos dados.\n\n${JSON.stringify(input)}`
  try {
    const response = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: process.env.OPENAI_TEXT_MODEL || 'gpt-5.6-luna', input: prompt }) })
    if (!response.ok) return { products, used: false }
    const payload = await response.json()
    const text = extractResponseText(payload).replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim()
    const parsed = JSON.parse(text)
    const byIndex = new Map((parsed.items || []).map(item => [Number(item.index), item]))
    return { used: true, products: products.map((product, index) => { const analysis = byIndex.get(index); if (!analysis) return product; return normalizeProduct({ ...product, problem: analysis.problem || '', audience: analysis.audience || '', benefits: analysis.benefits || [], demonstrations: analysis.demonstrations || [], trend: analysis.trendSignal ?? product.trend, viral: analysis.viral ?? product.viral, commercial: analysis.commercial ?? product.commercial, saturation: analysis.saturation ?? product.saturation, reason: analysis.reason || product.reason, sourceMetadata: { ...product.sourceMetadata, analysisProvider: 'OpenAI GPT-5.6 Luna' } }) }) }
  } catch { return { products, used: false } }
}

export async function discoverProducts({ query = '', sources = ['tiktok', 'shopee'], category = 'Todos', limit = 8 } = {}, fetchImpl = fetch) {
  const selectedSources = (sources || []).filter(source => sourceDefinitions[source]).slice(0, 4)
  const products = []; const seenUrls = new Set(); const warnings = []
  for (const sourceId of selectedSources) {
    const definition = sourceDefinitions[sourceId]
    for (const searchQuery of buildDiscoveryQueries(query, definition, category)) {
      const results = await searchWeb(searchQuery, definition, fetchImpl)
      for (const result of results) {
        if (seenUrls.has(result.url)) continue
        seenUrls.add(result.url)
        try {
          const page = await fetchText(result.url, fetchImpl)
          let product = extractPage(page.text, page.url, definition)
          if (!product) continue
          if (!product.image) product = enrichWithoutImage(product, await searchImages(product.name || result.title, fetchImpl))
          if (!product.image) continue
          products.push(product)
          if (products.length >= limit) break
        } catch { continue }
      }
      if (products.length >= limit) break
    }
    if (products.length >= limit) break
  }
  if (!products.length) warnings.push('Nenhum produto com imagem confiável foi encontrado. Tente uma busca mais específica ou outra fonte.')
  const ai = await applyAiAnalysis(products)
  const ranked = ai.products.map(product => ({ product, imagePriority: product.sourceMetadata?.imageConfidence || 0, score: product.opportunityScore?.score || 0 })).sort((a, b) => b.imagePriority - a.imagePriority || b.score - a.score).slice(0, Math.max(1, Math.min(20, Number(limit) || 8))).map(item => item.product)
  return { ok: true, products: ranked, count: ranked.length, sources: selectedSources.map(source => sourceDefinitions[source].label), warnings, mode: 'public-web-no-marketplace-api', analysis: ai.used ? 'OpenAI GPT-5.6 Luna' : 'análise local' }
}

export const discoverySources = Object.fromEntries(Object.entries(sourceDefinitions).map(([id, definition]) => [id, { id, label: definition.label, domain: definition.domain }]))
