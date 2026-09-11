import { extractTikTokProduct as extractBaseProduct } from './productImport.js'
import { normalizeProduct } from '../src/data/productDomain.js'

const timeoutMs = 5000
const blocked = /captcha|challenge|verify|loader|sprite|avatar|logo|icon/i

async function fetchImageCandidates(query, fetchImpl) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const url = `https://www.bing.com/images/search?q=${encodeURIComponent(`${query} produto`)}&count=8&setlang=pt-BR`
    const response = await fetchImpl(url, { redirect: 'follow', signal: controller.signal, headers: { Accept: 'text/html', 'Accept-Language': 'pt-BR,pt;q=0.9', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36' } })
    const html = await response.text()
    const images = []
    for (const match of html.matchAll(/"murl":"(https?:\/\/[^"\\]+)"/gi)) {
      const image = match[1].replaceAll('\\\\/', '/')
      if (!blocked.test(image) && !images.includes(image)) images.push(image)
      if (images.length >= 4) break
    }
    return images
  } catch { return [] } finally { clearTimeout(timer) }
}

export async function extractTikTokProductEnhanced(url, fetchImpl = fetch) {
  const result = await extractBaseProduct(url, fetchImpl)
  if (!result.ok || result.product?.image || !result.product?.name) return result
  const images = await fetchImageCandidates(result.product.name, fetchImpl)
  if (!images.length) return result
  const product = normalizeProduct({
    ...result.product,
    image: images[0],
    images: [...new Set([...(result.product.images || []), ...images])].slice(0, 8),
    sourceMetadata: { ...result.product.sourceMetadata, imageSource: 'public-image-search', imageConfidence: 65, extractedImageCount: images.length },
    status: 'Imagem encontrada na pesquisa',
  })
  const warnings = (result.warnings || []).filter(warning => !/nenhuma imagem/i.test(warning))
  return { ...result, product, warnings, requiresManual: !product.price || !product.description }
}
