import {
  DEFAULT_IMAGE_ASPECT_RATIO,
  DEFAULT_IMAGE_SIZE,
  getImageProviderAdapter,
  imageProviderModes,
  resolveImageProviderMode,
} from './providerAdapters'

// The backend is the source of truth for whether a real provider is configured.
// Keeping the frontend on API mode prevents a production build from silently
// locking the image workflow into the mock provider.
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

function createMockImage(concept) {
  const variation = escapeSvgText(concept.variation || 'Conceito visual')
  const title = escapeSvgText(concept.scene || 'Prévia visual')
  const cta = escapeSvgText(concept.cta || 'Aprovar para seguir')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024" role="img" aria-label="Mock visual do conceito"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#08110d"/><stop offset="100%" stop-color="#173125"/></linearGradient><linearGradient id="card" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#1b3528"/><stop offset="100%" stop-color="#12231b"/></linearGradient></defs><rect width="768" height="1024" fill="url(#bg)"/><rect x="40" y="40" width="688" height="944" rx="32" fill="url(#card)" stroke="#2f5440" stroke-width="2"/><rect x="88" y="92" width="592" height="560" rx="28" fill="#213e30"/><circle cx="384" cy="292" r="138" fill="#284a39"/><circle cx="384" cy="292" r="84" fill="#b7ff35" fill-opacity=".12"/><path d="M250 612C295 540 352 504 422 504C494 504 543 548 584 612" fill="none" stroke="#dfffe8" stroke-opacity=".8" stroke-width="14" stroke-linecap="round"/><rect x="112" y="706" width="220" height="40" rx="20" fill="#b7ff35"/><text x="222" y="733" text-anchor="middle" fill="#08110d" font-family="Arial, sans-serif" font-size="22" font-weight="700">MOCK 9:16</text><text x="112" y="796" fill="#89a79a" font-family="Arial, sans-serif" font-size="20" font-weight="700">Variação</text><text x="112" y="830" fill="#f3fff7" font-family="Arial, sans-serif" font-size="34" font-weight="700">${variation}</text><text x="112" y="890" fill="#89a79a" font-family="Arial, sans-serif" font-size="20" font-weight="700">Cena</text><text x="112" y="924" fill="#f3fff7" font-family="Arial, sans-serif" font-size="28" font-weight="700">${title}</text><text x="112" y="962" fill="#89a79a" font-family="Arial, sans-serif" font-size="18">CTA sugerido: ${cta}</text></svg>`

  const createdAt = new Date().toISOString()
  const imageUrl = svgToDataUrl(svg)

  return {
    id: `${concept.id}-preview-v${concept.version || 1}`,
    conceptId: concept.id,
    productId: concept.productId || '',
    formatId: concept.formatId || '',
    status: 'generated',
    createdAt,
    aspectRatio: DEFAULT_IMAGE_ASPECT_RATIO,
    resolution: DEFAULT_IMAGE_SIZE,
    imageUrl,
    imageData: null,
    url: imageUrl,
    b64Json: null,
    prompt: concept.prompt,
    provider: activeAdapter.id,
    providerId: activeAdapter.providerId,
    model: activeAdapter.model,
    version: concept.version || 1,
  }
}

function normalizeImage(image, fallbackConcept) {
  if (!image || !fallbackConcept) return null

  const imageData = image.imageData || image.b64Json || image.b64_json || null
  const imageUrl = image.imageUrl || image.url || ''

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

    const images = Array.isArray(data?.images)
      ? data.images
      : []

    if (!images.length) {
      throw new Error('O provider não retornou nenhuma imagem.')
    }

    const normalizedImages = concepts
      .map(concept => {
        const image = images.find(item => item?.conceptId === concept.id)
        return normalizeImage(image, concept)
      })
      .filter(Boolean)

    if (!normalizedImages.length) {
      throw new Error('O provider não retornou imagens válidas para os conceitos enviados.')
    }

    return normalizedImages
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('A geração demorou mais do que o esperado. Tente novamente.', { cause: error })
    }

    throw error
  } finally {
    window.clearTimeout(timeoutId)
  }
}

export async function generateImages(concepts) {
  if (!concepts.length) return []

  // Production and connected workspaces always go through the server endpoint.
  // The server decides between the real provider and its mock fallback based
  // on the stored credential, so a stale frontend build cannot disable images.
  if (providerMode === imageProviderModes.api) {
    return requestApiImages(concepts)
  }

  await new Promise(resolve => setTimeout(resolve, 700))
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
