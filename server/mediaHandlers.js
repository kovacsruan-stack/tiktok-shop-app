import {
  DEFAULT_IMAGE_ASPECT_RATIO,
  DEFAULT_IMAGE_MODEL,
  DEFAULT_IMAGE_MODEL_LABEL,
  DEFAULT_IMAGE_PROVIDER,
  DEFAULT_IMAGE_SIZE,
  DEFAULT_VIDEO_ASPECT_RATIO,
  DEFAULT_VIDEO_AUDIO_MODE,
  DEFAULT_VIDEO_DURATION_LABEL,
  DEFAULT_VIDEO_MODEL,
  DEFAULT_VIDEO_MODEL_LABEL,
  DEFAULT_VIDEO_PROVIDER,
  resolveImageProviderMode,
  resolveVideoProviderMode,
} from '../src/services/providerAdapters.js'

const imageRequestTimeoutMs = 120000
const videoRequestTimeoutMs = 90000
const maxVideoPromptLength = 8000
const maxImageBytes = 12 * 1024 * 1024
const maxImageConcepts = 3
const maxImagePromptLength = 9000
const maxImageConcepts = 3
const maxImagePromptLength = 9000
const maxImageConcepts = 3
const maxImagePromptLength = 9000
const maxImageConcepts = 3
const maxImagePromptLength = 9000
const maxImageConcepts = 3
const maxImagePromptLength = 9000
const maxImageConcepts = 3
const maxImagePromptLength = 9000
const allowedVideoTasks = new Set(['text_to_video', 'image_to_video', 'reference_to_video', 'edit', 'extend'])
const allowedAspectRatios = new Set(['9:16', '16:9', '1:1'])
const allowedResolutions = new Set(['360p', '720p', '1080p'])

function escapeSvgText(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function svgToDataUrl(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`
}

function parseJsonSafely(value) {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function createFriendlyProviderError({ provider, status, body, fallbackMessage }) {
  const message = body?.error?.message || body?.error?.details || body?.message || fallbackMessage

  if (status === 400) {
    return `${provider}: payload ou prompt inválido. Revise a geração e tente novamente.`
  }

  if (status === 401 || status === 403) {
    return `${provider}: falha de autenticação. Verifique a chave configurada no servidor.`
  }

  if (status === 404) {
    return `${provider}: endpoint ou modelo indisponível. Revise a configuração do provider.`
  }

  if (status === 408 || status === 504) {
    return `${provider}: a geração demorou mais do que o esperado. Tente novamente.`
  }

  if (status === 429) {
    return `${provider}: limite de uso atingido no momento. Aguarde um pouco e tente novamente.`
  }

  if (status >= 500) {
    return `${provider}: indisponível no momento. Tente novamente em instantes.`
  }

  return message || fallbackMessage
}

function providerError({ code, message, provider, retryable = false }) {
  return {
    ok: false,
    error: { code, message, provider, retryable },
  }
}

function buildMockImage(concept, model = 'mock-svg-preview') {
  const variation = escapeSvgText(concept.variation || 'Conceito visual')
  const title = escapeSvgText(concept.scene || 'Prévia visual')
  const cta = escapeSvgText(concept.cta || 'Aprovar para seguir')
  const createdAt = new Date().toISOString()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024" role="img" aria-label="Mock visual do conceito"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#08110d"/><stop offset="100%" stop-color="#173125"/></linearGradient><linearGradient id="card" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#1b3528"/><stop offset="100%" stop-color="#12231b"/></linearGradient></defs><rect width="768" height="1024" fill="url(#bg)"/><rect x="40" y="40" width="688" height="944" rx="32" fill="url(#card)" stroke="#2f5440" stroke-width="2"/><rect x="88" y="92" width="592" height="560" rx="28" fill="#213e30"/><circle cx="384" cy="292" r="138" fill="#284a39"/><circle cx="384" cy="292" r="84" fill="#b7ff35" fill-opacity=".12"/><path d="M250 612C295 540 352 504 422 504C494 504 543 548 584 612" fill="none" stroke="#dfffe8" stroke-opacity=".8" stroke-width="14" stroke-linecap="round"/><rect x="112" y="706" width="220" height="40" rx="20" fill="#b7ff35"/><text x="222" y="733" text-anchor="middle" fill="#08110d" font-family="Arial, sans-serif" font-size="22" font-weight="700">MOCK 9:16</text><text x="112" y="796" fill="#89a79a" font-family="Arial, sans-serif" font-size="20" font-weight="700">Variação</text><text x="112" y="830" fill="#f3fff7" font-family="Arial, sans-serif" font-size="34" font-weight="700">${variation}</text><text x="112" y="890" fill="#89a79a" font-family="Arial, sans-serif" font-size="20" font-weight="700">Cena</text><text x="112" y="924" fill="#f3fff7" font-family="Arial, sans-serif" font-size="28" font-weight="700">${title}</text><text x="112" y="962" fill="#89a79a" font-family="Arial, sans-serif" font-size="18">CTA sugerido: ${cta}</text></svg>`

  return {
    id: `${concept.id}-preview-v${concept.version || 1}`,
    conceptId: concept.id,
    productId: concept.productId || '',
    formatId: concept.formatId || '',
    status: 'generated',
    createdAt,
    provider: 'mock-image',
    providerId: DEFAULT_IMAGE_PROVIDER,
    model,
    modelLabel: 'Mock SVG Preview',
    aspectRatio: DEFAULT_IMAGE_ASPECT_RATIO,
    imageUrl: svgToDataUrl(svg),
    imageData: '',
    url: svgToDataUrl(svg),
    b64Json: null,
    prompt: concept.prompt,
    version: concept.version || 1,
  }
}

function buildImageResponse(concept, item, model) {
  const createdAt = new Date().toISOString()

  return {
    id: item?.id || `${concept.id}-generated-v${concept.version || 1}`,
    conceptId: concept.id,
    productId: concept.productId || '',
    formatId: concept.formatId || '',
    status: 'generated',
    createdAt,
    provider: 'openai-images-api',
    providerId: DEFAULT_IMAGE_PROVIDER,
    model,
    modelLabel: DEFAULT_IMAGE_MODEL_LABEL,
    aspectRatio: DEFAULT_IMAGE_ASPECT_RATIO,
    imageUrl: item?.url || '',
    imageData: item?.b64_json || null,
    url: item?.url || '',
    b64Json: item?.b64_json || null,
    prompt: concept.prompt,
    version: concept.version || 1,
  }
}

function buildMockVideoThumbnail({ productName, sceneTitle, durationLabel, audioLabel }) {
  const safeProductName = escapeSvgText(productName || 'Produto aprovado')
  const safeSceneTitle = escapeSvgText(sceneTitle || 'Cena principal')
  const safeDuration = escapeSvgText(durationLabel || DEFAULT_VIDEO_DURATION_LABEL)
  const safeAudioLabel = escapeSvgText(audioLabel || 'Com áudio')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280" viewBox="0 0 720 1280"><defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#08110d"/><stop offset="100%" stop-color="#1d3a2b"/></linearGradient><linearGradient id="card" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#183025"/><stop offset="100%" stop-color="#0d1712"/></linearGradient></defs><rect width="720" height="1280" fill="url(#bg)"/><rect x="42" y="46" width="636" height="1188" rx="36" fill="url(#card)" stroke="#335844" stroke-width="2"/><rect x="94" y="104" width="532" height="742" rx="28" fill="#224030"/><circle cx="360" cy="474" r="78" fill="#0c1712" fill-opacity=".72"/><path d="M338 426L408 474L338 522Z" fill="#f5fff8"/><rect x="114" y="920" width="210" height="38" rx="19" fill="#b7ff35"/><text x="219" y="945" text-anchor="middle" fill="#08110d" font-family="Arial, sans-serif" font-size="20" font-weight="700">PREVIA DE TESTE</text><text x="114" y="1018" fill="#89a79a" font-family="Arial, sans-serif" font-size="19" font-weight="700">Produto</text><text x="114" y="1052" fill="#f3fff7" font-family="Arial, sans-serif" font-size="32" font-weight="700">${safeProductName}</text><text x="114" y="1114" fill="#89a79a" font-family="Arial, sans-serif" font-size="19" font-weight="700">Cena aprovada</text><text x="114" y="1148" fill="#f3fff7" font-family="Arial, sans-serif" font-size="24" font-weight="700">${safeSceneTitle}</text><text x="114" y="1198" fill="#89a79a" font-family="Arial, sans-serif" font-size="18">${DEFAULT_VIDEO_ASPECT_RATIO} • ${safeDuration} • ${safeAudioLabel}</text></svg>`

  return svgToDataUrl(svg)
}

function buildMockVideoResponse(body, model = DEFAULT_VIDEO_MODEL) {
  const createdAt = new Date().toISOString()

  return {
    id: `${body?.id || 'video'}-mock`,
    status: 'generated',
    provider: 'google-video-placeholder',
    providerId: DEFAULT_VIDEO_PROVIDER,
    model,
    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,
    productId: body?.productId || '',
    imageId: body?.referenceImage?.id || '',
    storyboardId: body?.storyboardId || '',
    createdAt,
    aspectRatio: body?.aspectRatio || DEFAULT_VIDEO_ASPECT_RATIO,
    duration: body?.duration || '8-12s',
    durationLabel: body?.durationLabel || DEFAULT_VIDEO_DURATION_LABEL,
    audio: body?.audio || 'silent',
    audioMode: body?.audioMode || DEFAULT_VIDEO_AUDIO_MODE,
    previewLabel: 'Prévia simulada',
    thumbnailUrl: buildMockVideoThumbnail({
      productName: body?.productName,
      sceneTitle: body?.referenceConcept?.scene,
      durationLabel: body?.durationLabel,
      audioLabel: body?.audio === 'speech' ? 'Com áudio' : 'Sem fala',
    }),
    videoUrl: '',
    videoData: '',
    mimeType: '',
    prompt: body?.prompt || '',
    referenceConceptId: body?.referenceConcept?.id || '',
    version: body?.version || 1,
  }
}

function resolveImageMode(env) {
  return resolveImageProviderMode(env.IMAGE_PROVIDER || env.VITE_IMAGE_PROVIDER || 'mock')
}

function resolveVideoMode(env) {
  return resolveVideoProviderMode(env.VIDEO_PROVIDER || env.VIDEO_PROVIDER_MODE || env.VITE_VIDEO_PROVIDER || 'mock')
}

function ensureImagePayload(concepts = []) {
  if (!Array.isArray(concepts)) {
    const error = new Error('Payload inválido: conceitos ausentes.')
    error.status = 400
    error.code = 'INVALID_IMAGE_PAYLOAD'
    throw error
  }

  if (concepts.some(concept => !concept?.prompt)) {
    const error = new Error('Cada conceito precisa conter um prompt válido.')
    error.status = 400
    error.code = 'INVALID_IMAGE_CONCEPT'
    throw error
  }

  if (concepts.length > maxImageConcepts) {
    const error = new Error(`A geração permite no máximo ${maxImageConcepts} conceitos por solicitação.`)
    error.status = 400
    error.code = 'TOO_MANY_IMAGE_CONCEPTS'
    throw error
  }

  if (concepts.some(concept => String(concept.prompt || '').length > maxImagePromptLength)) {
    const error = new Error(`Cada prompt de imagem deve ter no máximo ${maxImagePromptLength} caracteres.`)
    error.status = 400
    error.code = 'IMAGE_PROMPT_TOO_LARGE'
    throw error
  }

  return concepts
}

function ensureVideoPayload(body = {}) {
  if (!body?.prompt || typeof body.prompt !== 'string' || body.prompt.length > maxVideoPromptLength) {
    const error = new Error('Prompt de vídeo ausente ou maior que 8000 caracteres.')
    error.status = 400
    error.code = 'INVALID_VIDEO_PROMPT'
    throw error
  }

  const task = body.task || 'image_to_video'
  if (!allowedVideoTasks.has(task)) {
    const error = new Error('Task de vídeo não permitida.')
    error.status = 400
    error.code = 'INVALID_VIDEO_TASK'
    throw error
  }

  if (!allowedAspectRatios.has(body.aspectRatio || DEFAULT_VIDEO_ASPECT_RATIO)) {
    const error = new Error('Aspect ratio de vídeo não permitido.')
    error.status = 400
    error.code = 'INVALID_VIDEO_ASPECT_RATIO'
    throw error
  }

  if (!allowedResolutions.has(body.resolution || '720p')) {
    const error = new Error('Resolução de vídeo não permitida.')
    error.status = 400
    error.code = 'INVALID_VIDEO_RESOLUTION'
    throw error
  }

  if (task !== 'text_to_video' && !body.previousInteractionId && !body?.referenceImageSource && !body?.referenceImage?.url && !body?.referenceImage?.b64Json) {
    throw new Error('Imagem aprovada inválida para gerar o vídeo.')
  }

  return body
}

function getOpenAiImageModel(env) {
  return env.OPENAI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL
}

function getGeminiVideoModel(env) {
  return env.GEMINI_VIDEO_MODEL || DEFAULT_VIDEO_MODEL
}

function getImageSize(env) {
  return env.OPENAI_IMAGE_SIZE || DEFAULT_IMAGE_SIZE
}

function parseReferenceDataUrl(value = '') {
  const match = String(value || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i)
  return match ? { mimeType: match[1].toLowerCase(), data: match[2] } : null
}

async function loadReferenceImage(source) {
  if (!source) return null
  const parsed = parseReferenceDataUrl(source)
  if (parsed) {
    const bytes = Buffer.from(parsed.data, 'base64')
    if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    return { ...parsed, bytes }
  }
  let url
  try { url = new URL(String(source)) } catch { throw new Error('Referência visual inválida.') }
  if (url.protocol !== 'https:') throw new Error('Referências visuais externas precisam usar HTTPS.')
  const hostname = url.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1' || hostname.startsWith('10.') || hostname.startsWith('192.168.') || hostname.startsWith('169.254.')) throw new Error('Referência visual externa não permitida.')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Não foi possível baixar a referência visual (HTTP ${response.status}).`)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) throw new Error('A referência visual retornou um formato não permitido.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
  return { mimeType, data: bytes.toString('base64'), bytes }
}

async function loadGenerationReferences(concept) {
  const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 4)
  const references = []
  for (const source of sources) references.push(await loadReferenceImage(source))
  return references
}

async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const form = new FormData()
    form.append('model', model)
    form.append('prompt', concept.prompt)
    form.append('size', size)
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    for (let index = 0; index < references.length; index += 1) {
      const reference = references[index]
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType.split('/')[1]}`)
    }
    const response = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: controller.signal,
    })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_IMAGE_EDIT_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const item = data?.data?.[0]
    const image = buildImageResponse(concept, item, model)
    if (!image.imageUrl && !image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências fornecidas.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

function parseReferenceDataUrl(value = '') {
  const match = String(value || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i)
  return match ? { mimeType: match[1].toLowerCase(), data: match[2] } : null
}

async function loadReferenceImage(source) {
  if (!source) return null
  const parsed = parseReferenceDataUrl(source)
  if (parsed) {
    const bytes = Buffer.from(parsed.data, 'base64')
    if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    return { ...parsed, bytes }
  }
  let url
  try { url = new URL(String(source)) } catch { throw new Error('Referência visual inválida.') }
  if (url.protocol !== 'https:') throw new Error('Referências visuais externas precisam usar HTTPS.')
  const hostname = url.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1' || hostname.startsWith('10.') || hostname.startsWith('192.168.') || hostname.startsWith('169.254.')) throw new Error('Referência visual externa não permitida.')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Não foi possível baixar a referência visual (HTTP ${response.status}).`)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) throw new Error('A referência visual retornou um formato não permitido.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
  return { mimeType, data: bytes.toString('base64'), bytes }
}

async function loadGenerationReferences(concept) {
  const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 4)
  const references = []
  for (const source of sources) references.push(await loadReferenceImage(source))
  return references
}

async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const form = new FormData()
    form.append('model', model)
    form.append('prompt', concept.prompt)
    form.append('size', size)
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    for (let index = 0; index < references.length; index += 1) {
      const reference = references[index]
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType.split('/')[1]}`)
    }
    const response = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: controller.signal,
    })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_IMAGE_EDIT_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const item = data?.data?.[0]
    const image = buildImageResponse(concept, item, model)
    if (!image.imageUrl && !image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências fornecidas.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

function parseReferenceDataUrl(value = '') {
  const match = String(value || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i)
  return match ? { mimeType: match[1].toLowerCase(), data: match[2] } : null
}

async function loadReferenceImage(source) {
  if (!source) return null
  const parsed = parseReferenceDataUrl(source)
  if (parsed) {
    const bytes = Buffer.from(parsed.data, 'base64')
    if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    return { ...parsed, bytes }
  }
  let url
  try { url = new URL(String(source)) } catch { throw new Error('Referência visual inválida.') }
  if (url.protocol !== 'https:') throw new Error('Referências visuais externas precisam usar HTTPS.')
  const hostname = url.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1' || hostname.startsWith('10.') || hostname.startsWith('192.168.') || hostname.startsWith('169.254.')) throw new Error('Referência visual externa não permitida.')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Não foi possível baixar a referência visual (HTTP ${response.status}).`)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) throw new Error('A referência visual retornou um formato não permitido.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
  return { mimeType, data: bytes.toString('base64'), bytes }
}

async function loadGenerationReferences(concept) {
  const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 4)
  const references = []
  for (const source of sources) references.push(await loadReferenceImage(source))
  return references
}

async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const form = new FormData()
    form.append('model', model)
    form.append('prompt', concept.prompt)
    form.append('size', size)
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    for (let index = 0; index < references.length; index += 1) {
      const reference = references[index]
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType.split('/')[1]}`)
    }
    const response = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: form, signal: controller.signal })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_IMAGE_EDIT_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const item = data?.data?.[0]
    const image = buildImageResponse(concept, item, model)
    if (!image.imageUrl && !image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências fornecidas.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally { clearTimeout(timeoutId) }
}

function parseReferenceDataUrl(value = '') {
  const match = String(value || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i)
  return match ? { mimeType: match[1].toLowerCase(), data: match[2] } : null
}

async function loadReferenceImage(source) {
  if (!source) return null
  const parsed = parseReferenceDataUrl(source)
  if (parsed) {
    const bytes = Buffer.from(parsed.data, 'base64')
    if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    return { ...parsed, bytes }
  }
  let url
  try { url = new URL(String(source)) } catch { throw new Error('Referência visual inválida.') }
  if (url.protocol !== 'https:') throw new Error('Referências visuais externas precisam usar HTTPS.')
  const hostname = url.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1' || hostname.startsWith('10.') || hostname.startsWith('192.168.') || hostname.startsWith('169.254.')) throw new Error('Referência visual externa não permitida.')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Não foi possível baixar a referência visual (HTTP ${response.status}).`)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) throw new Error('A referência visual retornou um formato não permitido.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
  return { mimeType, data: bytes.toString('base64'), bytes }
}

async function loadGenerationReferences(concept) {
  const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 4)
  const references = []
  for (const source of sources) references.push(await loadReferenceImage(source))
  return references
}

async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const form = new FormData()
    form.append('model', model)
    form.append('prompt', concept.prompt)
    form.append('size', size)
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    for (let index = 0; index < references.length; index += 1) {
      const reference = references[index]
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType.split('/')[1]}`)
    }
    const response = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: form, signal: controller.signal })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_IMAGE_EDIT_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const item = data?.data?.[0]
    const image = buildImageResponse(concept, item, model)
    if (!image.imageUrl && !image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências fornecidas.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally { clearTimeout(timeoutId) }
}

function parseReferenceDataUrl(value = '') {
  const match = String(value || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i)
  return match ? { mimeType: match[1].toLowerCase(), data: match[2] } : null
}

async function loadReferenceImage(source) {
  if (!source) return null
  const parsed = parseReferenceDataUrl(source)
  if (parsed) {
    const bytes = Buffer.from(parsed.data, 'base64')
    if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    return { ...parsed, bytes }
  }
  let url
  try { url = new URL(String(source)) } catch { throw new Error('Referência visual inválida.') }
  if (url.protocol !== 'https:') throw new Error('Referências visuais externas precisam usar HTTPS.')
  const hostname = url.hostname.toLowerCase()
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1' || hostname.startsWith('10.') || hostname.startsWith('192.168.') || hostname.startsWith('169.254.')) throw new Error('Referência visual externa não permitida.')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Não foi possível baixar a referência visual (HTTP ${response.status}).`)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) throw new Error('A referência visual retornou um formato não permitido.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
  return { mimeType, data: bytes.toString('base64'), bytes }
}

async function loadGenerationReferences(concept) {
  const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])].filter(Boolean).slice(0, 4)
  const references = []
  for (const source of sources) references.push(await loadReferenceImage(source))
  return references
}

async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const form = new FormData()
    form.append('model', model)
    form.append('prompt', concept.prompt)
    form.append('size', size)
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    for (let index = 0; index < references.length; index += 1) {
      const reference = references[index]
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType.split('/')[1]}`)
    }
    const response = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}` }, body: form, signal: controller.signal })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_IMAGE_EDIT_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const item = data?.data?.[0]
    const image = buildImageResponse(concept, item, model)
    if (!image.imageUrl && !image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências fornecidas.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally { clearTimeout(timeoutId) }
}

function parseReferenceDataUrl(value = '') {
  const match = String(value || '').match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/i)
  return match ? { mimeType: match[1].toLowerCase(), data: match[2] } : null
}

async function loadReferenceImage(source) {
  if (!source) return null
  const parsed = parseReferenceDataUrl(source)
  if (parsed) {
    const bytes = Buffer.from(parsed.data, 'base64')
    if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
    return { ...parsed, bytes }
  }

  let url
  try { url = new URL(String(source)) } catch { throw new Error('Referência visual inválida.') }
  if (url.protocol !== 'https:') throw new Error('Referências visuais externas precisam usar HTTPS.')
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Não foi possível baixar a referência visual (HTTP ${response.status}).`)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) throw new Error('A referência visual retornou um formato não permitido.')
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length > maxImageBytes) throw new Error('A referência visual excede o tamanho máximo permitido.')
  return { mimeType, data: bytes.toString('base64'), bytes }
}

async function loadGenerationReferences(concept) {
  const sources = [concept?.productImage, ...(Array.isArray(concept?.modelReferences) ? concept.modelReferences : [])]
    .filter(Boolean)
    .slice(0, 4)
  const references = []
  for (const source of sources) references.push(await loadReferenceImage(source))
  return references
}

async function generateOpenAiImageWithReferences(concept, env, references) {
  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)
  try {
    const form = new FormData()
    form.append('model', model)
    form.append('prompt', concept.prompt)
    form.append('size', size)
    form.append('quality', 'medium')
    form.append('output_format', 'png')
    for (let index = 0; index < references.length; index += 1) {
      const reference = references[index]
      form.append('image[]', new Blob([reference.bytes], { type: reference.mimeType }), `reference-${index + 1}.${reference.mimeType.split('/')[1]}`)
    }

    const response = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: controller.signal,
    })
    const text = await response.text()
    const data = parseJsonSafely(text)
    if (!response.ok) {
      const error = new Error(createFriendlyProviderError({ provider: 'OpenAI Images', status: response.status, body: data, fallbackMessage: 'Não foi possível gerar a imagem com as referências.' }))
      error.status = response.status
      error.code = 'OPENAI_IMAGE_EDIT_FAILED'
      error.requestId = response.headers.get('x-request-id') || ''
      throw error
    }
    const item = data?.data?.[0]
    const image = buildImageResponse(concept, item, model)
    if (!image.imageUrl && !image.imageData) throw new Error('A OpenAI não retornou uma imagem válida para as referências fornecidas.')
    return image
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('OpenAI Images: tempo limite excedido ao gerar a imagem com referências.', { cause: error })
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

function normalizeMimeType(value = '') {
  const normalized = String(value || '').toLowerCase()

  if (normalized.includes('jpeg')) return 'image/jpeg'
  if (normalized.includes('webp')) return 'image/webp'
  return 'image/png'
}

function parseDataUrl(value = '') {
  const match = String(value || '').match(/^data:(.+?);base64,(.+)$/)

  if (!match) {
    return null
  }

  return {
    mimeType: match[1],
    data: match[2],
  }
}

function assertImageDataSize(data = '') {
  if (Buffer.byteLength(data, 'base64') > maxImageBytes) {
    const error = new Error('A imagem aprovada excede o tamanho máximo permitido.')
    error.status = 400
    error.code = 'IMAGE_TOO_LARGE'
    throw error
  }
}

async function urlToBase64(url) {
  let parsedUrl

  try {
    parsedUrl = new URL(url)
  } catch {
    throw new Error('URL da imagem aprovada inválida.')
  }

  const allowedHosts = new Set([
    'oaidalleapiprodscus.blob.core.windows.net',
    'files.openai.com',
  ])

  if (parsedUrl.protocol !== 'https:' || !allowedHosts.has(parsedUrl.hostname)) {
    throw new Error('A imagem aprovada precisa ser uma imagem inline ou uma URL emitida pelo provider permitido.')
  }

  const response = await fetch(url)

  if (!response.ok) {
    throw new Error('Não foi possível baixar a imagem aprovada para enviar ao provider de vídeo.')
  }

  const arrayBuffer = await response.arrayBuffer()

  const data = Buffer.from(arrayBuffer).toString('base64')
  assertImageDataSize(data)
  const mimeType = normalizeMimeType(response.headers.get('content-type') || 'image/png')

  if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType)) {
    throw new Error('O provider retornou um tipo MIME de imagem não permitido.')
  }

  return { mimeType, data }
}

async function resolveApprovedImageData(body = {}) {
  if (body.referenceImage?.b64Json) {
    assertImageDataSize(body.referenceImage.b64Json)
    return {
      mimeType: 'image/png',
      data: body.referenceImage.b64Json,
    }
  }

  const source = body.referenceImageSource || body.referenceImage?.url || ''
  const parsed = parseDataUrl(source)

  if (parsed) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(parsed.mimeType)) {
      throw new Error('Tipo MIME de imagem não permitido.')
    }
    assertImageDataSize(parsed.data)
    return parsed
  }

  if (source.startsWith('http://') || source.startsWith('https://')) {
    return urlToBase64(source)
  }

  throw new Error('Imagem aprovada inválida para envio ao provider de vídeo.')
}

async function generateOpenAiImage(concept, env) {
  const references = await loadGenerationReferences(concept)
  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)

  const references = await loadGenerationReferences(concept)
  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)

  const references = await loadGenerationReferences(concept)
  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)

  const references = await loadGenerationReferences(concept)
  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)

  const references = await loadGenerationReferences(concept)
  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)

  const references = await loadGenerationReferences(concept)
  if (references.length) return generateOpenAiImageWithReferences(concept, env, references)

  const apiKey = env.OPENAI_API_KEY
  const model = getOpenAiImageModel(env)
  const size = getImageSize(env)
  const maxAttempts = 3
  let lastError = null

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), imageRequestTimeoutMs)

    try {
      const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          prompt: concept.prompt,
          size,
          quality: 'medium',
          output_format: 'png',
        }),
        signal: controller.signal,
      })

      const text = await response.text()
      const data = parseJsonSafely(text)

      if (!response.ok) {
        const providerMessage = data?.error?.message || data?.error?.details || data?.message || ''
        const requestId = response.headers.get('x-request-id') || ''
        const error = new Error(createFriendlyProviderError({
          provider: 'OpenAI Images',
          status: response.status,
          body: data,
          fallbackMessage: 'Não foi possível gerar a imagem no momento.',
        }))
        error.status = response.status
        error.code = 'OPENAI_IMAGE_REQUEST_FAILED'
        error.requestId = requestId
        error.providerMessage = providerMessage
        throw error
      }

      const item = data?.data?.[0]
      const image = buildImageResponse(concept, item, model)

      if (!image.imageUrl && !image.imageData) {
        throw new Error('A OpenAI não retornou uma imagem válida para este conceito.')
      }

      return image
    } catch (error) {
      if (error.name === 'AbortError') {
        lastError = new Error('OpenAI Images: tempo limite excedido ao gerar a imagem.', { cause: error })
      } else {
        lastError = error
      }

      const retryable = [502, 503, 504].includes(lastError?.status)
      if (!retryable || attempt === maxAttempts) break
      await new Promise(resolve => setTimeout(resolve, 1500 * attempt))
    } finally {
      clearTimeout(timeoutId)
    }
  }

  if (lastError?.requestId) {
    throw new Error(`${lastError.message} (request ${lastError.requestId})`, { cause: lastError })
  }

  throw lastError || new Error('Não foi possível gerar a imagem no momento.')
}

function buildGeminiInput(body, approvedImage) {
  const input = []

  if (body.task !== 'text_to_video' && !body.previousInteractionId) {
    input.push({ type: 'image', data: approvedImage.data, mime_type: approvedImage.mimeType })
  }

  input.push({ type: 'text', text: body.prompt })
  return input
}

function getInteractionId(data) {
  return data?.id || data?.interaction_id || data?.interactionId || ''
}

function getInteractionStatus(data) {
  const status = String(data?.status || '').toLowerCase()
  if (['completed', 'failed', 'processing', 'in_progress', 'generating', 'pending'].includes(status)) {
    return status === 'completed' ? 'COMPLETED' : status === 'failed' ? 'FAILED' : 'GENERATING'
  }

  return data?.output ? 'COMPLETED' : 'GENERATING'
}

function extractInteractionVideo(data = {}) {
  const outputs = Array.isArray(data?.output) ? data.output : []
  const video = outputs.find(item => item?.type === 'video' || item?.mime_type?.startsWith('video/'))
  const directVideo = data?.output_video || data?.outputVideo || null
  return {
    mimeType: directVideo?.mime_type || directVideo?.mimeType || video?.mime_type || video?.mimeType || 'video/mp4',
    videoData: directVideo?.data || directVideo?.video_data || video?.data || video?.video_data || '',
    videoUrl: directVideo?.url || directVideo?.uri || directVideo?.file_uri || video?.url || video?.uri || video?.file_uri || '',
  }
}

async function requestGemini(path, options, env) {
  const apiKey = env.GEMINI_API_KEY
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), videoRequestTimeoutMs)

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/interactions${path}`, {
      ...options,
      headers: {
        ...(options.headers || {}),
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: controller.signal,
    })
    const text = await response.text()
    const data = parseJsonSafely(text)

    if (!response.ok) {
      throw new Error(createFriendlyProviderError({
        provider: 'Gemini Omni',
        status: response.status,
        body: data,
        fallbackMessage: 'Não foi possível processar a interação de vídeo.',
      }))
    }

    return data
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Gemini Omni: tempo limite excedido.', { cause: error })
    }

    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

async function startGeminiVideo(body, env) {
  const model = getGeminiVideoModel(env)
  const approvedImage = body.task === 'text_to_video' ? null : await resolveApprovedImageData(body)
  const data = await requestGemini('', {
    method: 'POST',
    body: JSON.stringify({
      model,
      previous_interaction_id: body.previousInteractionId || undefined,
      input: buildGeminiInput(body, approvedImage),
      generation_config: {
        video_config: {
          task: body.task || 'image_to_video',
        },
      },
      response_format: {
        type: 'video',
        aspect_ratio: body.aspectRatio || DEFAULT_VIDEO_ASPECT_RATIO,
        resolution: body.resolution || '720p',
      },
    }),
  }, env)

  const interactionId = getInteractionId(data)
  if (!interactionId) {
    throw new Error('O Gemini não retornou um interactionId válido.')
  }

  const result = extractInteractionVideo(data)

  return {
    id: `${body.id || 'video'}-v${body.version || 1}`,
    interactionId,
    previousInteractionId: body.previousInteractionId || '',
    status: result.videoData || result.videoUrl ? 'COMPLETED' : getInteractionStatus(data),
    provider: 'google-gemini-video-api',
    providerId: DEFAULT_VIDEO_PROVIDER,
    model,
    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,
    productId: body.productId || '',
    imageId: body.referenceImage?.id || '',
    storyboardId: body.storyboardId || '',
    createdAt: new Date().toISOString(),
    aspectRatio: body.aspectRatio || DEFAULT_VIDEO_ASPECT_RATIO,
    resolution: body.resolution || '720p',
    duration: body.duration || '8-12s',
    durationLabel: body.durationLabel || DEFAULT_VIDEO_DURATION_LABEL,
    prompt: body.prompt,
    task: body.task || 'image_to_video',
    videoUrl: result.videoUrl || (result.videoData ? `data:${result.mimeType};base64,${result.videoData}` : ''),
    videoData: result.videoData,
    mimeType: result.mimeType,
    version: body.version || 1,
  }
}

async function getGeminiVideo(interactionId, env, fallback = {}) {
  if (!interactionId || !/^[A-Za-z0-9._:-]+$/.test(interactionId)) {
    const error = new Error('interactionId inválido.')
    error.status = 400
    throw error
  }

  const data = await requestGemini(`/${encodeURIComponent(interactionId)}`, { method: 'GET' }, env)
  const status = getInteractionStatus(data)
  const result = extractInteractionVideo(data)

  if (status === 'COMPLETED' && !result.videoData && !result.videoUrl) {
    throw new Error('O Gemini concluiu a interação sem retornar um vídeo.')
  }

  return {
    ...fallback,
    interactionId,
    status,
    videoUrl: result.videoUrl || (result.videoData ? `data:${result.mimeType};base64,${result.videoData}` : ''),
    videoData: result.videoData,
    mimeType: result.mimeType,
    previewLabel: status === 'COMPLETED' ? 'Vídeo gerado' : 'Gerando vídeo',
  }
}

export async function handleImageGeneration(body = {}, env = process.env) {
  const mode = resolveImageMode(env)
  const concepts = ensureImagePayload(body?.concepts || [])

  if (!concepts.length) {
    return {
      status: 200,
      payload: { ok: true, images: [] },
    }
  }

  if (mode !== 'api') {
    return {
      status: 200,
      payload: {
        ok: true,
        images: concepts.map(concept => buildMockImage(concept)),
      },
    }
  }

  if (!env.OPENAI_API_KEY) {
    return {
      status: 500,
      payload: providerError({
        code: 'OPENAI_NOT_CONFIGURED',
        message: 'OpenAI não está configurada. Defina OPENAI_API_KEY no servidor ou use IMAGE_PROVIDER=mock.',
        provider: 'openai',
      }),
    }
  }

  let images

  try {
    images = []
    for (const concept of concepts) images.push(await generateOpenAiImage(concept, env))
  } catch (error) {
    return {
      status: 502,
      payload: providerError({
        code: 'OPENAI_IMAGE_GENERATION_FAILED',
        message: error.message || 'Não foi possível gerar a imagem no provider OpenAI.',
        provider: 'openai',
        retryable: true,
      }),
    }
  }

  return {
    status: 200,
    payload: { ok: true, images },
  }
}

export async function handleVideoGeneration(body = {}, env = process.env) {
  ensureVideoPayload(body)

  const mode = resolveVideoMode(env)

  if (mode !== 'api') {
    return {
      status: 200,
      payload: { video: buildMockVideoResponse(body) },
    }
  }

  if (!env.GEMINI_API_KEY) {
    return {
      status: 500,
      payload: { error: 'GEMINI_API_KEY não configurada no servidor.' },
    }
  }

  try {
    const video = await startGeminiVideo(body, env)

    return {
      status: video.status === 'FAILED' ? 502 : video.status === 'COMPLETED' ? 200 : 202,
      payload: { video },
    }
  } catch (error) {
    return {
      status: error.status || 502,
      payload: providerError({
        code: error.code || 'GEMINI_VIDEO_GENERATION_FAILED',
        message: error.message || 'Não foi possível gerar o vídeo no provider Gemini.',
        provider: 'gemini',
        retryable: error.status === 429 || !error.status || error.status >= 500,
      }),
    }
  }
}

export async function handleVideoStatus(interactionId, env = process.env) {
  if (!interactionId) {
    return { status: 400, payload: { error: 'interactionId ausente.' } }
  }

  const mode = resolveVideoMode(env)
  if (mode !== 'api') {
    return { status: 200, payload: { video: { interactionId, status: 'COMPLETED' } } }
  }

  if (!env.GEMINI_API_KEY) {
    return { status: 500, payload: { error: 'GEMINI_API_KEY não configurada no servidor.' } }
  }

  try {
    return {
      status: 200,
      payload: { video: await getGeminiVideo(interactionId, env) },
    }
  } catch (error) {
    return {
      status: error.status || 502,
      payload: { error: error.message || 'Não foi possível consultar o vídeo.' },
    }
  }
}
