import { analyzeProduct } from './productAnalysis'
import { buildVideoDirection, buildStructuredStoryboard, videoBudgetProfiles } from './videoDirector'
import {
  DEFAULT_VIDEO_ASPECT_RATIO,
  DEFAULT_VIDEO_AUDIO_MODE,
  DEFAULT_VIDEO_MODEL,
  DEFAULT_VIDEO_MODEL_LABEL,
  DEFAULT_VIDEO_PROVIDER,
  DEFAULT_VIDEO_PROVIDER_LABEL,
} from '../services/providerAdapters'

export const videoUiStatuses = {
  idle: 'idle',
  generating: 'generating',
  generated: 'generated',
  error: 'error',
  approved: 'approved',
}

function getGeneratedSource(image) {
  if (image?.url) return image.url
  if (image?.b64Json) return `data:image/png;base64,${image.b64Json}`
  return ''
}

export function selectApprovedVideoReference({ concepts = [], approvedIndexes = [], generatedImages = [] }) {
  const approvedConcepts = concepts.filter(concept => approvedIndexes.includes(concept.index))
  const referenceConcept = approvedConcepts.find(concept => {
    const image = generatedImages.filter(item => item.conceptId === concept.id).sort((a, b) => (b.version || 1) - (a.version || 1))[0]
    return Boolean(getGeneratedSource(image))
  }) || null
  if (!referenceConcept) return null
  const referenceImage = generatedImages.filter(item => item.conceptId === referenceConcept.id).sort((a, b) => (b.version || 1) - (a.version || 1))[0] || null
  return { concept: referenceConcept, image: referenceImage, imageSource: getGeneratedSource(referenceImage) }
}

export function buildStoryboardSummary(plan, product, approvedImageId = '') {
  const analysis = plan.analysis || analyzeProduct(product, plan.objective)
  return buildStructuredStoryboard({ product, plan, analysis, approvedImageId })
}

export function buildVideoGenerationInput({ product, model, plan, concepts = [], approvedIndexes = [], generatedImages = [], version = 1 }) {
  const reference = selectApprovedVideoReference({ concepts, approvedIndexes, generatedImages })
  if (!reference) return null
  const analysis = plan.analysis || analyzeProduct(product, plan.objective)
  const direction = buildVideoDirection({
    product,
    model,
    plan,
    analysis,
    approvedImage: reference.image,
    approvedConcept: reference.concept,
    version,
    budgetProfile: videoBudgetProfiles.balanced,
  })
  const hasVoice = plan.audio === 'speech' || plan.audioMode === 'speech' || plan.voice === true || plan.voiceEnabled === true

  return {
    id: `video-${reference.concept.id}-v${version}`,
    workspaceId: product.workspaceId || model.workspaceId || '',
    strategyId: direction.strategyId,
    storyboardId: direction.storyboardId,
    productId: product.id,
    productName: product.name,
    providerId: DEFAULT_VIDEO_PROVIDER,
    providerLabel: DEFAULT_VIDEO_PROVIDER_LABEL,
    model: DEFAULT_VIDEO_MODEL,
    modelLabel: DEFAULT_VIDEO_MODEL_LABEL,
    aspectRatio: DEFAULT_VIDEO_ASPECT_RATIO,
    resolution: direction.resolution,
    duration: plan.duration,
    durationLabel: 'Vídeo curto',
    audio: plan.audio,
    audioMode: DEFAULT_VIDEO_AUDIO_MODE,
    voice: hasVoice,
    voiceEnabled: hasVoice,
    storyboard: direction.storyboard,
    referenceConcept: reference.concept,
    referenceImage: reference.image,
    referenceImageSource: reference.imageSource,
    prompt: direction.prompt,
    promptVersion: direction.promptVersion,
    task: direction.task,
    budgetProfile: direction.budgetProfile,
    version,
    sceneId: direction.storyboard[0]?.id || '',
  }
}
