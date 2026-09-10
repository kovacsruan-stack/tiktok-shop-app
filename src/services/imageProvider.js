import {
  DEFAULT_IMAGE_ASPECT_RATIO,
  DEFAULT_IMAGE_SIZE,
  getImageProviderAdapter,
  imageProviderModes,
  resolveImageProviderMode,
} from './providerAdapters'

const providerMode = resolveImageProviderMode(
  import.meta.env.IMAGE_PROVIDER ||
  import.meta.env.VITE_IMAGE_PROVIDER ||
  'api',
)
const requestTimeoutMs = 60000
const activeAdapter = getImageProviderAdapter(providerMode)

function escapeSvgText(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function svgToDataUrl(svg) {
  const bytes = new TextEncoder().encode(svg)
  let binary = ''

  bytes.forEach(byte => {
    binary += String.fromCharCode(byte)
  })

  return `data:image/svg+xml;base64,${btoa(binary)}`
}

function createMockImage(concept, fallbackReason = '') {
  const productName = escapeSvgText(concept.productName || concept.product?.name || 'Produto selecionado')
  const category = escapeSvgText(concept.category || concept.product?.category || 'Produto')
  const variation = escapeSvgText(concept.variation || 'Conceito visual')
  const title = escapeSvgText(concept.scene || 'Prévia visual')
  const cta = escapeSvgText(concept.cta || 'Aprovar para seguir')
  const hook = escapeSvgText(concept.hook || concept.prompt?.slice(0, 80) || 'Mostrar o benefício principal')
  const reason = escapeSvgText(fallbackReason || 'Prévia local disponível')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024" role="img" aria-label="Mock visual contextual do produto"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#08110d"/><stop offset="100%" stop-color="#173125"/></linearGradient><linearGradient id="card" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#1b3528"/><stop offset="100%" stop-color="#12231b"/></linearGradient></defs><rect width="768" height="1024" fill="url(#bg)"/><rect x="34" y="34" width="700" height="956" rx="34" fill="url(#card)" stroke="#2f5440" stroke-width="2"/><rect x="76" y="76" width="616" height="500" rx="28" fill="#213e30"/><rect x="166" y="142" width="436" height="300" rx="54" fill="#2b4e3c"/><circle cx="384" cy="292" r="112" fill="#0e1b14" fill-opacity=".7"/><circle cx="384" cy="292" r="82" fill="#b7ff35" fill-opacity=".12"/><path d="M300 382C326 334 350 314 384 314C418 314 442 334 468 382" fill="none" stroke="#dfffe8" stroke-opacity=".85" stroke-width="14" stroke-linecap="round"/><rect x="98" y="612" width="190" height="38" rx="19" fill="#b7ff35"/><text x="193" y="637" text-anchor="middle" fill="#08110d" font-family="Arial, sans-serif" font-size="20" font-weight="700">MOCK • 9:16</text><text x="98" y="700" fill="#89a79a" font-family="Arial, sans-serif" font-size="18" font-weight="700">Produto</text><text x="98" y="738" fill="#f3fff7" font-family="Arial, sans-serif" font-size="30" font-weight="700">${productName}</text><text x="98" y="770" fill="#89a79a" font-family="Arial, sans-serif" font-size="17">${category} • ${variation}</text><text x="98" y="820" fill="#89a79a" font-family="Arial, sans-serif" font-size="18" font-weight="700">Gancho</text><text x="98" y="852" fill="#f3fff7" font-family="Arial, sans-serif" font-size="21">${hook}</text><text x="98" y="894" fill="#89a79a" font-family="Arial, sans-serif" font-size="18" font-weight="700">Cena</text><text x="98" y="926" fill="#f3fff7" font-family="Arial, sans-serif" font-size="21">${title}</text><text x="98" y="962" fill="#89a79a" font-family="Arial, sans-serif" font-size="15">${cta} • ${reason}</text></svg>`
  const imageUrl = svgToDataUrl(svg)

  return {
    id: `${concept.id}-mock-v${concept.version || 1}`,
    conceptId: concept.id,
    productId: concept.productId || '',
    formatId: concept.formatId || '',
    status: 'generated',
    createdAt: new Date().toISOString(),
    aspectRatio: DEFAULT_IMAGE_ASPECT_RATIO,
    resolution: DEFAULT_IMAGE_SIZE,
    imageUrl,
    imageData: null,
    url: imageUrl,
    b64Json: null,
    prompt: concept.prompt,
    provider: 'mock-image-fallback',
    providerId: 'mock',
    model: 'mock-svg-product-preview',
    modelLabel: 'Mock contextual de produto',
    generationSource: 'mock-fallback',
    fallbackReason: fallbackReason || '',
    version: concept.version || 1,
  }
}

function normalizeImage(image, fallbackConcept) {
  if (!image || !fallbackConcept) return null

  const imageData = image.imageData || image.b64Json || image.b64_json || null
  const imageUrl = image.imageUrl || image.url || ''

  if (!imageUrl && !imageData) return null

  return {
    id: image.id || `${fallbackConcept.id}-generated`,
    conceptId: image.conceptId || fallbackConcept.id,
    productId: image.productId || fallbackConcept.productId || '',
    formatId: image.formatId || fallbackConcept.formatId || '',
    status: image.status || 'generated',
    createdAt: image.createdAt || new Date().toISOString(),
    aspectRatio: image.aspectRatio || DEFAULT_IMAGE_ASPECT_RATIO,
    resolution: image.resolution || DEFAULT_IMAGE_SIZE,
    imageUrl,
    imageData,
    url: imageUrl,
    b64Json: imageData,
    prompt: image.prompt || fallbackConcept.prompt,
    provider: image.provider || activeAdapter.id,
    providerId: image.providerId || activeAdapter.providerId,
    model: image.model || activeAdapter.model,
    modelLabel: image.modelLabel || '',
    generationSource: image.generationSource || 'provider',
    fallbackReason: image.fallbackReason || '',
    version: image.version || fallbackConcept.version || 1,
  }
}

async function requestApiImages(concepts) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs)

  try {
    const response = await fetch('/api/images/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ concepts }),
      signal: controller.signal,
    })

    let data = null

    try {
      data = await response.json()
    } catch {
      data = null
    }

    if (!response.ok) {
      const message = data?.error?.message || data?.error || `Falha no endpoint de imagens (HTTP ${response.status}).`
      throw new Error(message)
    }

    if (data?.ok === false) {
      throw new Error(data.error?.message || 'O provider de imagens recusou a geração.')
    }

    const images = Array.isArray(data?.images) ? data.images : []

    return concepts.map(concept => normalizeImage(
      images.find(item => item?.conceptId === concept.id),
      concept,
    ) || createMockImage(concept, 'O provider não retornou uma imagem válida para este conceito.'))
  } catch (error) {
    const message = error.name === 'AbortError'
      ? 'A geração real excedeu o tempo limite de 60s.'
      : error.message || 'Falha desconhecida no provider de imagens.'

    return concepts.map(concept => createMockImage(concept, message))
  } finally {
    window.clearTimeout(timeoutId)
  }
}

export async function generateImages(concepts) {
  if (!concepts.length) return []

  if (providerMode === imageProviderModes.api) {
    return requestApiImages(concepts)
  }

  await new Promise(resolve => setTimeout(resolve, 350))
  return concepts.map(createMockImage)
}

export function getImageProviderMode() {
  return providerMode
}

export function getImageProviderContext() {
  return {
    mode: providerMode,
    ...activeAdapter,
  }
}
