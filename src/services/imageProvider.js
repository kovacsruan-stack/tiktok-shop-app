import {
  DEFAULT_IMAGE_ASPECT_RATIO,
  DEFAULT_IMAGE_SIZE,
  getImageProviderAdapter,
  imageProviderModes,
  resolveImageProviderMode,
} from './providerAdapters'
import { estimateImageCost, recordUsage } from './usageTracker'

const providerMode = resolveImageProviderMode(
  import.meta.env.IMAGE_PROVIDER ||
  import.meta.env.VITE_IMAGE_PROVIDER ||
  'api',
)
const requestTimeoutMs = 120000
const activeAdapter = getImageProviderAdapter(providerMode)

function createIdempotencyKey() {
  return typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `image-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function normalizeImage(image, fallbackConcept) {
  if (!image || !fallbackConcept) return null
  const imageData = image.imageData || image.b64Json || image.b64_json || null
  const imageUrl = image.imageUrl || image.url || ''
  if (!imageUrl && !imageData) return null
  return {
    ...image,
    id: image.id || `${fallbackConcept.id}-generated`, conceptId: image.conceptId || fallbackConcept.id,
    productId: image.productId || fallbackConcept.productId || '', formatId: image.formatId || fallbackConcept.formatId || '',
    status: image.status || 'generated', createdAt: image.createdAt || new Date().toISOString(),
    aspectRatio: image.aspectRatio || DEFAULT_IMAGE_ASPECT_RATIO, resolution: image.resolution || DEFAULT_IMAGE_SIZE,
    imageUrl, imageData, url: imageUrl, b64Json: imageData,
    prompt: image.prompt || fallbackConcept.prompt, provider: image.provider || activeAdapter.id,
    providerId: image.providerId || activeAdapter.providerId, model: image.model || activeAdapter.model,
    modelLabel: image.modelLabel || '', generationSource: image.generationSource || 'provider', fallbackReason: image.fallbackReason || '',
    version: image.version || fallbackConcept.version || 1,
  }
}

function recordImageUsage(images, concepts) {
  images.forEach(image => {
    if (!image || image.generationSource === 'mock-fallback') return
    const concept = concepts.find(item => item.id === image.conceptId)
    recordUsage({
      action: 'image',
      provider: image.providerId || activeAdapter.providerId,
      costUsd: estimateImageCost(concept?.quality || 'medium', image.resolution || DEFAULT_IMAGE_SIZE),
      estimated: true,
      details: { conceptId: image.conceptId || '', model: image.model || activeAdapter.model, resolution: image.resolution || DEFAULT_IMAGE_SIZE, version: image.version || 1 },
    })
  })
}

async function requestApiImages(concepts) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs)
  const idempotencyKey = createIdempotencyKey()
  try {
    const response = await fetch('/api/images/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ concepts: concepts.map(concept => ({ ...concept, prompt: String(concept.prompt || '').slice(0, 9000), productImage: concept.productImage || null, modelReferences: Array.isArray(concept.modelReferences) ? concept.modelReferences.slice(0, 3) : [] })) }), signal: controller.signal,
    })
    let data = null
    try { data = await response.json() } catch { data = null }
    if (!response.ok) throw new Error(data?.error?.message || data?.error || `Falha no endpoint de imagens (HTTP ${response.status}).`)
    if (data?.ok === false) throw new Error(data.error?.message || 'O provider de imagens recusou a geração.')
    const images = Array.isArray(data?.images) ? data.images : []
    const normalizedImages = concepts.map(concept => normalizeImage(images.find(item => item?.conceptId === concept.id), concept))
    const missing = normalizedImages.findIndex(image => !image)
    if (missing >= 0) throw new Error(`O provider não retornou uma imagem válida para o conceito ${concepts[missing]?.id || missing + 1}.`)
    recordImageUsage(normalizedImages, concepts)
    return normalizedImages
  } catch (error) {
    const message = error.name === 'AbortError' ? 'A geração real excedeu o tempo limite de 120s.' : error.message || 'Falha desconhecida no provider de imagens.'
    throw new Error(message, { cause: error })
  } finally { window.clearTimeout(timeoutId) }
}

export async function generateImages(concepts) {
  if (!concepts.length) return []
  if (providerMode === imageProviderModes.api) return requestApiImages(concepts)
  throw new Error('O provider de imagens está configurado em modo mock. Ative o provider OpenAI no servidor para gerar imagens reais.')
}

export function getImageProviderMode() { return providerMode }
export function getImageProviderContext() { return { mode: providerMode, ...activeAdapter } }