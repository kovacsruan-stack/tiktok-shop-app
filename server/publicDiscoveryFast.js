import { normalizeProduct, productSources } from '../src/data/productDomain.js'
import { getProviderSecret } from './providerSecrets.js'
import { mergeAiProduct } from './productAi.js'

const timeoutMs = 30000
const maxPageBytes = 3 * 1024 * 1024
const maxResultsPerSource = 8

const sourceDefinitions = {
  tiktok: { label: 'TikTok Shop', domains: ['shop.tiktok.com', 'tiktok.com'], source: productSources.tiktokShop },
  shopee: { label: 'Shopee', domains: ['shopee.com.br'], source: productSources.shopee },
  mercadoLivre: { label: 'Mercado Livre', domains: ['mercadolivre.com.br', 'mercadolivre.com'], source: productSources.web },
  web: { label: 'Web', domains: [], source: productSources.web },
}

const excludedWebDomains = [
  'shop.tiktok.com', 'tiktok.com',
  'shopee.com.br',
  'mercadolivre.com.br', 'mercadolivre.com',
]

const blockedImage = /captcha|challenge|verify|loader|sprite|avatar|logo|icon|favicon/i

function decode(value) {
  return String(value || '')
    .replaceAll('\\/', '/')
    .replaceAll('\\u002F', '/')
    .replaceAll('\\u0026', '&')
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .trim()
}

function clean(value) {
  return decode(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function absoluteUrl(value, base = '') {
  try {
    const url = new URL(decode(value), base || undefined)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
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
      for (const item of entries) {
        if (String(item?.['@type'] || '').toLowerCase().includes('product')) products.push(item)
      }
    } catch {}
  }
  return products
}

function validForSource(url, source) {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
    if (source.domains.length) return source.domains.some(domain => host === domain || host.endsWith(`.${domain}`))
    return !excludedWebDomains.some(domain => host === domain || host.endsWith(`.${domain}`))
  } catch {
    return false
  }
}

function extractImages(html, pageUrl, json) {
  const images = []
  const add = value => {
    const url = absoluteUrl(value, pageUrl)
    if (!url || images.includes(url) || blockedImage.test(url) || !/^https?:\/\//i.test(url)) return
    images.push(url)
  }
  const jsonImages = Array.isArray(json?.image) ? json.image : [json?.image]
  jsonImages.forEach(item => add(typeof item === 'string' ? item : item?.url))
  add(meta(html, 'og:image'))
  add(meta(html, 'twitter:image'))
  const attrs = html.match(/(?:src|data-src|data-original|data-lazy-src|data-image|srcset)=["'][^"']+["']/gi) || []
  for (const attr of attrs.slice(0, 250)) {
    const raw = attr.replace(/^[^=]+=["']|["']$/g, '')
    raw.split(',').forEach(part => add(part.trim().split(/\s+/)[0]))
    if (images.length >= 8) break
  }
  return images.slice(0, 8)
}

function extractPrice(html, json, offers) {
  const direct = offers?.price ?? offers?.lowPrice ?? json?.price
  const directNumber = parseNumber(direct)
  if (directNumber !== null && directNumber > 0) return directNumber
  const metaPrice = meta(html, 'product:price:amount') || meta(html, 'product:price') || meta(html, 'price')
  const metaNumber = parseNumber(metaPrice)
  if (metaNumber !== null && metaNumber > 0) return metaNumber
  for (const pattern of [
    /R\$\s*([0-9]{1,3}(?:\.[0-9]{3})*(?:,[0-9]{2})?)/i,
    /"price"\s*:\s*["']?([0-9]+(?:[.,][0-9]{1,2})?)/i,
    /"salePrice"\s*:\s*["']?([0-9]+(?:[.,][0-9]{1,2})?)/i,
  ]) {
    const value = parseNumber(html.match(pattern)?.[1])
    if (value !== null && value > 0) return value
  }
  return null
}

function extractProduct(html, pageUrl, source, candidate) {
  const json = jsonLdProducts(html)[0] || {}
  const offers = Array.isArray(json.offers) ? json.offers[0] : json.offers || {}
  const images = extractImages(html, pageUrl, json)
  const name = clean(json.name || meta(html, 'og:title') || meta(html, 'twitter:title') || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || candidate.name)
  const description = clean(json.description || meta(html, 'og:description') || meta(html, 'description') || candidate.description)
  const price = extractPrice(html, json, offers) ?? parseNumber(candidate.price)
  const currency = clean(offers.priceCurrency || meta(html, 'product:price:currency') || candidate.currency || 'BRL') || 'BRL'
  const image = images[0] || null
  if (!name || !image) return null
  return normalizeProduct({
    id: `${source.source}-${Buffer.from(pageUrl || candidate.productUrl || name).toString('base64url').slice(0, 40)}`,
    name,
    category: clean(json.category) || candidate.category || 'Não identificada',
    price,
    currency,
    image,
    images,
    rating: parseNumber(json.aggregateRating?.ratingValue),
    reviewCount: parseNumber(json.aggregateRating?.reviewCount),
    description,
    url: pageUrl || candidate.productUrl || '',
    source: source.source,
    sourceLabel: source.label,
    sourceMetadata: {
      discoveryMethod: 'openai-web-search',
      imageSource: 'product-page',
      imageConfidence: 96,
      extractedImageCount: images.length,
      discoveredAt: new Date().toISOString(),
      researchProvider: 'openai',
    },
    status: 'Imagem encontrada na página do produto',
  })
}

async function fetchText(url) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36',
      },
    })
    const text = (await response.text()).slice(0, maxPageBytes)
    return { ok: response.ok, status: response.status, url: response.url || url, text }
  } finally {
    clearTimeout(timer)
  }
}

function parseOutputText(data) {
  if (typeof data?.output_text === 'string') return data.output_text
  return (Array.isArray(data?.output) ? data.output : [])
    .filter(item => item?.type === 'message')
    .flatMap(item => Array.isArray(item.content) ? item.content : [])
    .map(item => item?.text || '')
    .filter(Boolean)
    .join('\n')
}

function sourcePrompt(query, category, source) {
  const domainRule = source.domains.length
    ? `Use ONLY product pages from these domains: ${source.domains.join(', ')}.`
    : `Use ecommerce product pages on the open web, excluding: ${excludedWebDomains.join(', ')}.`
  return `Pesquise produtos reais para o Achados em 1 Min. Consulta: "${query}". Categoria: "${category}". Fonte selecionada: ${source.label}. ${domainRule} Retorne somente produtos físicos reais e páginas específicas de produto, não artigos, hotéis, serviços, páginas institucionais, categorias ou resultados de pesquisa. Não invente URLs, preços ou produtos. Prefira páginas brasileiras quando possível. Retorne até ${maxResultsPerSource} produtos distintos.`
}

async function searchOpenAI({ query, category, source, apiKey }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const body = {
      model: process.env.OPENAI_PRODUCT_SEARCH_MODEL || 'gpt-5.6-luna',
      input: [
        { role: 'system', content: 'Você é o mecanismo de descoberta de produtos do Achados em 1 Min. Pesquise a web com precisão. Nunca fabrique resultados. A URL deve ser a página real do produto encontrada pela pesquisa.' },
        { role: 'user', content: sourcePrompt(query, category, source) },
      ],
      tools: [{
        type: 'web_search',
        ...(source.domains.length ? { filters: { allowed_domains: source.domains } } : {}),
      }],
      text: {
        format: {
          type: 'json_schema',
          name: 'product_discovery',
          strict: true,
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              products: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    name: { type: 'string' },
                    category: { type: 'string' },
                    description: { type: 'string' },
                    price: { type: ['number', 'null'] },
                    currency: { type: 'string' },
                    productUrl: { type: 'string' },
                  },
                  required: ['name', 'category', 'description', 'price', 'currency', 'productUrl'],
                },
              },
            },
            required: ['products'],
          },
        },
      },
    }
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      const error = new Error(data?.error?.message || `OpenAI Web Search retornou HTTP ${response.status}.`)
      error.status = response.status
      throw error
    }
    const text = parseOutputText(data)
    const parsed = JSON.parse(text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)?.[1] || text)
    return Array.isArray(parsed?.products) ? parsed.products : []
  } finally {
    clearTimeout(timer)
  }
}

async function enrichCandidate(candidate, source, query) {
  if (!candidate?.productUrl || !validForSource(candidate.productUrl, source)) return null
  const page = await fetchText(candidate.productUrl).catch(() => null)
  if (!page?.ok || !validForSource(page.url || candidate.productUrl, source)) return null
  const product = extractProduct(page.text, page.url, source, candidate)
  if (!product) return null
  return product
}

export async function discoverPublicProducts({ query = '', sources: selected = ['tiktok', 'shopee'], category = 'Todos', limit = 8 } = {}) {
  const apiKey = await getProviderSecret('openai')
  if (!apiKey) {
    const error = new Error('OpenAI não está configurada. Configure a integração OpenAI antes de pesquisar produtos.')
    error.status = 503
    throw error
  }

  const sourceIds = (selected || []).filter(id => sourceDefinitions[id]).slice(0, 4)
  const term = String(query || '').trim()
  if (!term) return { products: [], warnings: ['Digite um produto para pesquisar.'], usedAi: false, discoveryMethod: 'openai-web-search' }

  const batches = await Promise.all(sourceIds.map(async id => {
    const source = sourceDefinitions[id]
    try {
      const candidates = await searchOpenAI({ query: term, category, source, apiKey })
      return { source, candidates }
    } catch (error) {
      return { source, candidates: [], error: error.message }
    }
  }))

  const products = []
  const seenUrls = new Set()
  const seenNames = new Set()
  const sourceErrors = []

  for (const batch of batches) {
    if (batch.error) sourceErrors.push(`${batch.source.label}: ${batch.error}`)
    for (const candidate of batch.candidates.slice(0, maxResultsPerSource)) {
      if (products.length >= limit) break
      const normalizedUrl = String(candidate.productUrl || '').trim()
      if (!normalizedUrl || seenUrls.has(normalizedUrl)) continue
      seenUrls.add(normalizedUrl)
      const product = await enrichCandidate(candidate, batch.source, term)
      if (!product) continue
      const nameKey = product.name.toLowerCase().replace(/\s+/g, ' ').trim()
      if (seenNames.has(nameKey)) continue
      seenNames.add(nameKey)
      const enriched = mergeAiProduct(product, {
        name: product.name,
        category: product.category,
        description: product.description,
        price: product.price,
        currency: product.currency,
        imageUrl: product.image,
        productUrl: product.url,
        audience: '',
        problem: '',
        benefits: [],
        demonstrations: [],
        useMoments: [],
        materials: [],
        demand: 0,
        trend: 0,
        competition: 0,
        viral: 0,
        demonstrability: 0,
        videoPotential: 0,
        commercialPotential: 0,
        differentiation: 0,
        productionFeasibility: 0,
        confidence: 0,
        score: 0,
        recommendation: 'Analisar',
        rationale: 'Produto localizado por OpenAI Web Search e confirmado na página pública.',
      })
      enriched.sourceMetadata = {
        ...(enriched.sourceMetadata || {}),
        discoveryMethod: 'openai-web-search',
        sourceFilter: batch.source.label,
      }
      products.push(enriched)
    }
  }

  return {
    products,
    warnings: products.length ? sourceErrors : [...sourceErrors, 'Nenhum produto real com imagem da página foi confirmado nas fontes selecionadas.'],
    usedAi: true,
    discoveryMethod: 'openai-web-search',
  }
}
