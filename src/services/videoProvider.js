import {
  DEFAULT_VIDEO_ASPECT_RATIO,
  DEFAULT_VIDEO_AUDIO_MODE,
  DEFAULT_VIDEO_DURATION_LABEL,
  getVideoProviderAdapter,
  videoProviderModes,
  resolveVideoProviderMode,
} from './providerAdapters'
import { estimateVideoCost, recordUsage } from './usageTracker'

const providerMode = resolveVideoProviderMode(
  import.meta.env.VITE_VIDEO_PROVIDER ||
  import.meta.env.VIDEO_PROVIDER ||
  videoProviderModes.mock,
)
const requestTimeoutMs = 90000
const pollingIntervalMs = 2500
const activeAdapter = getVideoProviderAdapter(providerMode)

function createIdempotencyKey() {
  return typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `video-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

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
  bytes.forEach(byte => { binary += String.fromCharCode(byte) })
  return `data:image/svg+xml;base64,${btoa(binary)}`
}

function createMockThumbnail({ productName, sceneTitle, durationLabel, audioLabel }) {
  const safeProductName = escapeSvgText(productName || 'Produto aprovado')
  const safeSceneTitle = escapeSvgText(sceneTitle || 'Cena principal')
  const safeDuration = escapeSvgText(durationLabel || DEFAULT_VIDEO_DURATION_LABEL)
  const safeAudioLabel = escapeSvgText(audioLabel || 'Com áudio')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280" role="img" aria-label="Prévia simulada do vídeo"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#08110d"/><stop offset="100%" stop-color="#1d3a2b"/></linearGradient><linearGradient id="glass" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#173024" stop-opacity=".94"/><stop offset="100%" stop-color="#0d1813" stop-opacity=".98"/></linearGradient></defs><rect width="720" height="1280" fill="url(#bg)"/><rect x="42" y="46" width="636" height="1188" rx="36" fill="url(#glass)" stroke="#335844" stroke-width="2"/><rect x="94" y="104" width="532" height="742" rx="28" fill="#224030"/><circle cx="360" cy="444" r="128" fill="#2d543f"/><circle cx="360" cy="444" r="88" fill="#b7ff35" fill-opacity=".12"/><circle cx="360" cy="474" r="76" fill="#0c1712" fill-opacity=".72"/><path d="M338 426L408 474L338 522Z" fill="#f5fff8"/><rect x="114" y="920" width="210" height="38" rx="19" fill="#b7ff35"/><text x="219" y="945" text-anchor="middle" fill="#08110d" font-family="Arial, sans-serif" font-size="20" font-weight="700">PREVIA DE TESTE</text><text x="114" y="1018" fill="#89a79a" font-family="Arial, sans-serif" font-size="19" font-weight="700">Produto</text><text x="114" y="1052" fill="#f3fff7" font-family="Arial, sans-serif" font-size="32" font-weight="700">${safeProductName}</text><text x="114" y="1114" fill="#89a79a" font-family="Arial, sans-serif" font-size="19" font-weight="700">Cena aprovada</text><text x="114" y="1148" fill="#f3fff7" font-family="Arial, sans-serif" font-size="24" font-weight="700">${safeSceneTitle}</text><text x="114" y="1198" fill="#89a79a" font-family="Arial, sans-serif" font-size="18">9:16 • ${safeDuration} • ${safeAudioLabel}</text></svg>`
  return svgToDataUrl(svg)
}

function normalizeVideo(video, fallbackInput) {
  if (!video || !fallbackInput) return null
  const normalizedVideoUrl = video.videoUrl || (video.videoData ? `data:${video.mimeType || 'video/mp4'};base64,${video.videoData}` : '')
  return {
    id: video.id || `${fallbackInput.id}-generated`, status: video.status || 'COMPLETED', provider: video.provider || activeAdapter.id, providerId: video.providerId || activeAdapter.providerId,
    model: video.model || activeAdapter.model, modelLabel: video.modelLabel || activeAdapter.modelLabel, interactionId: video.interactionId || '', previousInteractionId: video.previousInteractionId || fallbackInput.previousInteractionId || '',
    productId: video.productId || fallbackInput.productId || '', imageId: video.imageId || fallbackInput.referenceImage?.id || '', storyboardId: video.storyboardId || fallbackInput.storyboardId || '', createdAt: video.createdAt || new Date().toISOString(),
    aspectRatio: video.aspectRatio || fallbackInput.aspectRatio || DEFAULT_VIDEO_ASPECT_RATIO, resolution: video.resolution || fallbackInput.resolution || '720p', duration: video.duration || fallbackInput.duration,
    durationLabel: video.durationLabel || fallbackInput.durationLabel || DEFAULT_VIDEO_DURATION_LABEL, audio: video.audio || fallbackInput.audio, audioMode: video.audioMode || fallbackInput.audioMode || DEFAULT_VIDEO_AUDIO_MODE,
    previewLabel: video.previewLabel || 'Prévia simulada', thumbnailUrl: video.thumbnailUrl || '', videoUrl: normalizedVideoUrl, videoData: video.videoData || '', mimeType: video.mimeType || 'video/mp4',
    prompt: video.prompt || fallbackInput.prompt, task: video.task || fallbackInput.task || 'image_to_video', referenceConceptId: video.referenceConceptId || fallbackInput.referenceConcept?.id || '', version: video.version || fallbackInput.version || 1,
  }
}

function createMockVideo(input) {
  return normalizeVideo({
    id: `${input.id}-mock`, status: 'generated', provider: activeAdapter.id, providerId: activeAdapter.providerId, model: activeAdapter.model, modelLabel: activeAdapter.modelLabel,
    aspectRatio: input.aspectRatio, duration: input.duration, durationLabel: input.durationLabel, audio: input.audio, audioMode: input.audioMode, previewLabel: 'Vídeo mock',
    thumbnailUrl: createMockThumbnail({ productName: input.productName, sceneTitle: input.referenceConcept?.scene, durationLabel: input.durationLabel, audioLabel: input.audio === 'speech' ? 'Com áudio' : 'Sem fala' }),
    prompt: input.prompt, referenceConceptId: input.referenceConcept?.id || '', version: input.version || 1,
  }, input)
}

function parseDurationSeconds(value) {
  const match = String(value || '').match(/(\d+(?:\.\d+)?)/)
  return match ? Number(match[1]) : 8
}

function recordGoogleVideoUsage(video, input) {
  if (providerMode !== videoProviderModes.api || !video) return
  const seconds = parseDurationSeconds(video.duration || input?.duration || input?.durationLabel || 8)
  recordUsage({
    action: 'video',
    provider: 'google',
    costUsd: estimateVideoCost(seconds),
    estimated: true,
    details: {
      seconds,
      model: video.model || activeAdapter.model,
      resolution: video.resolution || input?.resolution || '720p',
      audio: video.audio || input?.audio || 'silent',
      interactionId: video.interactionId || '',
    },
  })
}

async function requestApiVideo(input) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), requestTimeoutMs)
  const idempotencyKey = createIdempotencyKey()
  try {
    const response = await fetch('/api/video/generate', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(input), signal: controller.signal })
    let data = null
    try { data = await response.json() } catch { data = null }
    if (!response.ok) throw new Error(data?.error || 'Não foi possível gerar o vídeo pelo provider configurado.')
    let normalized = normalizeVideo(data?.video, input)
    if (!normalized) throw new Error('O provider de vídeo não retornou uma prévia válida.')
    if (normalized.status !== 'COMPLETED') {
      if (!normalized.interactionId) throw new Error('O provider não retornou um interactionId para acompanhar a geração.')
      const startedAt = Date.now()
      while (Date.now() - startedAt < requestTimeoutMs) {
        await new Promise(resolve => window.setTimeout(resolve, pollingIntervalMs))
        const statusResponse = await fetch(`/api/video/generate?interactionId=${encodeURIComponent(normalized.interactionId)}`, { signal: controller.signal })
        const statusData = await statusResponse.json().catch(() => null)
        if (!statusResponse.ok) throw new Error(statusData?.error || 'Não foi possível consultar o status do vídeo.')
        normalized = normalizeVideo({ ...normalized, ...statusData?.video }, input)
        if (normalized.status === 'FAILED') throw new Error('A geração do vídeo falhou no provider Gemini.')
        if (normalized.status === 'COMPLETED' && (normalized.videoUrl || normalized.videoData)) break
      }
      if (normalized.status !== 'COMPLETED') throw new Error('A geração de vídeo excedeu o tempo limite. Tente novamente.')
    }
    recordGoogleVideoUsage(normalized, input)
    return normalized
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('A geração de vídeo demorou mais do que o esperado. Tente novamente.', { cause: error })
    throw error
  } finally { window.clearTimeout(timeoutId) }
}

export async function generateVideo(input) {
  if (!input) throw new Error('Nenhum prompt de vídeo foi preparado.')
  if (providerMode === videoProviderModes.api) return requestApiVideo(input)
  await new Promise(resolve => window.setTimeout(resolve, 1600))
  return createMockVideo(input)
}

export async function editVideo(input, previousInteractionId) {
  if (!previousInteractionId) throw new Error('Não é possível editar sem a interação anterior.')
  return generateVideo({ ...input, task: 'edit', previousInteractionId })
}

export function getVideoStatus(interactionId) {
  if (!interactionId) return Promise.reject(new Error('interactionId ausente.'))
  return fetch(`/api/video/generate?interactionId=${encodeURIComponent(interactionId)}`).then(async response => {
    const data = await response.json().catch(() => null)
    if (!response.ok) throw new Error(data?.error || 'Não foi possível consultar o status do vídeo.')
    return data?.video || null
  })
}

export function getVideoProviderContext() { return { mode: providerMode, ...activeAdapter } }
