export const providerCapabilities = {
  image: 'image',
  video: 'video',
  audio: 'audio',
}

export const DEFAULT_IMAGE_PROVIDER = 'openai'
export const DEFAULT_IMAGE_PROVIDER_LABEL = 'OpenAI'
export const DEFAULT_IMAGE_MODEL = 'gpt-image-2'
export const DEFAULT_IMAGE_MODEL_LABEL = 'GPT Image 2'
export const DEFAULT_IMAGE_SIZE = '1024x1536'
export const DEFAULT_IMAGE_ASPECT_RATIO = '9:16'

export const DEFAULT_VIDEO_PROVIDER = 'google'
export const DEFAULT_VIDEO_PROVIDER_LABEL = 'Google'
export const DEFAULT_VIDEO_MODEL = 'gemini-omni-1.1-flash'
export const DEFAULT_VIDEO_MODEL_LABEL = 'Gemini Omni 1.1 Flash'
export const DEFAULT_VIDEO_ASPECT_RATIO = '9:16'
export const DEFAULT_VIDEO_AUDIO_MODE = 'native'
export const DEFAULT_VIDEO_DURATION_LABEL = 'Vídeo curto'

export const imageProviderModes = {
  mock: 'mock',
  api: 'api',
}

export const videoProviderModes = {
  mock: 'mock',
  api: 'api',
}

export const audioProviderAdapters = {
  default: {
    id: 'native-video-audio',
    providerId: DEFAULT_VIDEO_PROVIDER,
    capability: providerCapabilities.audio,
    name: 'Native Video Audio',
    model: DEFAULT_VIDEO_MODEL,
    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,
    transport: 'server-managed',
    runtimeStatus: 'provider-managed',
  },
}

export const imageProviderAdapters = {
  [imageProviderModes.mock]: {
    id: 'mock-image',
    providerId: DEFAULT_IMAGE_PROVIDER,
    capability: providerCapabilities.image,
    name: 'Mock Image Provider',
    model: 'mock-svg-preview',
    modelLabel: 'Mock SVG Preview',
    aspectRatio: DEFAULT_IMAGE_ASPECT_RATIO,
    size: DEFAULT_IMAGE_SIZE,
    transport: 'local',
    runtimeStatus: 'ready',
  },
  [imageProviderModes.api]: {
    id: 'openai-images-api',
    providerId: DEFAULT_IMAGE_PROVIDER,
    capability: providerCapabilities.image,
    name: 'OpenAI Images API',
    model: DEFAULT_IMAGE_MODEL,
    modelLabel: DEFAULT_IMAGE_MODEL_LABEL,
    aspectRatio: DEFAULT_IMAGE_ASPECT_RATIO,
    size: DEFAULT_IMAGE_SIZE,
    transport: 'server-endpoint',
    runtimeStatus: 'server-managed',
  },
}

export const videoProviderAdapters = {
  [videoProviderModes.mock]: {
    id: 'google-video-placeholder',
    providerId: DEFAULT_VIDEO_PROVIDER,
    capability: providerCapabilities.video,
    name: 'Google Gemini Mock Video',
    model: DEFAULT_VIDEO_MODEL,
    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,
    aspectRatio: DEFAULT_VIDEO_ASPECT_RATIO,
    audioMode: DEFAULT_VIDEO_AUDIO_MODE,
    transport: 'local-mock',
    runtimeStatus: 'test-mode',
  },
  [videoProviderModes.api]: {
    id: 'google-gemini-video-api',
    providerId: DEFAULT_VIDEO_PROVIDER,
    capability: providerCapabilities.video,
    name: 'Google Gemini Video API',
    model: DEFAULT_VIDEO_MODEL,
    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,
    aspectRatio: DEFAULT_VIDEO_ASPECT_RATIO,
    audioMode: DEFAULT_VIDEO_AUDIO_MODE,
    transport: 'server-endpoint',
    runtimeStatus: 'server-managed',
  },
}

export function getImageProviderAdapter(mode = imageProviderModes.mock) {
  return imageProviderAdapters[mode] || imageProviderAdapters[imageProviderModes.mock]
}

export function getVideoProviderAdapter(mode = videoProviderModes.mock) {
  return videoProviderAdapters[mode] || videoProviderAdapters[videoProviderModes.mock]
}

export function getAudioProviderAdapter() {
  return audioProviderAdapters.default
}

export function resolveImageProviderMode(value = '') {
  const normalized = String(value || '').trim().toLowerCase()

  if (['api', 'openai'].includes(normalized)) {
    return imageProviderModes.api
  }

  return imageProviderModes.mock
}

export function resolveVideoProviderMode(value = '') {
  const normalized = String(value || '').trim().toLowerCase()

  if (['api', 'gemini', 'google'].includes(normalized)) {
    return videoProviderModes.api
  }

  return videoProviderModes.mock
}
