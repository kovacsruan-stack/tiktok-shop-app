import { DEFAULT_VIDEO_ASPECT_RATIO, DEFAULT_VIDEO_AUDIO_MODE, DEFAULT_VIDEO_MODEL, DEFAULT_VIDEO_PROVIDER } from '../services/providerAdapters'
import { createPromptVersion } from './promptVersioning'
import { buildCreativeVideoPrompt } from '../services/promptEngine'

export const videoTasks = {
  textToVideo: 'text_to_video',
  imageToVideo: 'image_to_video',
  referenceToVideo: 'reference_to_video',
  edit: 'edit',
  extend: 'extend',
}

export const videoBudgetProfiles = {
  economy: {
    id: 'economy',
    label: 'Economy',
    aspectRatio: DEFAULT_VIDEO_ASPECT_RATIO,
    resolution: '720p',
    durationLabel: 'Vídeo curto',
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced',
    aspectRatio: DEFAULT_VIDEO_ASPECT_RATIO,
    resolution: '720p',
    durationLabel: 'Vídeo curto',
  },
  quality: {
    id: 'quality',
    label: 'Quality',
    aspectRatio: DEFAULT_VIDEO_ASPECT_RATIO,
    resolution: '720p',
    durationLabel: 'Vídeo curto',
  },
}

export function buildStructuredStoryboard({
  product,
  plan,
  analysis,
  approvedImageId = '',
}) {
  return plan.sceneStructure.map((scene, index) => ({
    id: `${product.id}-scene-${index + 1}`,
    order: index + 1,
    objective: plan.objective,
    hook: index === 0 ? plan.hook : '',
    product: product.name,
    camera: index === 0 ? 'smartphone handheld natural' : 'smartphone vertical estabilizado de forma orgânica',
    framing: plan.framing,
    environment: analysis?.naturalEnvironment || plan.environment,
    lighting: plan.visualApproach?.lighting || 'luz natural suave',
    audio: plan.videoStrategy.audioLabel,
    duration: plan.videoStrategy.structure[index] || plan.duration,
    approvedImageId,
    title: scene,
    detail: plan.videoStrategy.structure[index] || 'Desenvolvimento visual orientado ao produto.',
    action: plan.action,
    visual: scene,
    movement: plan.visualApproach?.camera || 'movimento natural e curto',
    textOverlay: index === 0 ? plan.hook : index === plan.sceneStructure.length - 1 ? plan.cta : '',
    prompt: `${scene}. ${plan.action}. Preservar produto e uso real.`,
    style: plan.visualApproach?.style || 'UGC natural',
  }))
}

export function buildVideoDirection({
  product,
  model,
  plan,
  analysis,
  approvedImage,
  approvedConcept,
  version = 1,
  budgetProfile = videoBudgetProfiles.balanced,
}) {
  const storyboard = buildStructuredStoryboard({
    product,
    plan,
    analysis,
    approvedImageId: approvedImage?.id || '',
  })

  const prompt = buildCreativeVideoPrompt({
    product,
    creativeDNA: plan.creativeDNA,
    strategy: { ...(plan.selectedStrategy || plan), model },
    concept: approvedConcept,
    storyboard,
    objective: plan.objective,
    audio: plan.audio,
    environment: storyboard[0]?.environment || plan.environment,
    framing: storyboard[0]?.framing || plan.framing,
    lighting: approvedConcept?.lighting || storyboard[0]?.lighting,
    style: approvedConcept?.style || storyboard[0]?.style,
    duration: plan.duration,
    aspectRatio: budgetProfile.aspectRatio,
    audioMode: DEFAULT_VIDEO_AUDIO_MODE,
    cameraMotion: 'câmera de smartphone natural, movimento humano plausível e continuidade entre produto, personagem e ambiente',
    consistencyNotes: [
      'usar somente a imagem aprovada pelo usuário como referência visual',
      'preservar produto, modelo, roupa, ambiente e identidade visual aprovados',
      'evitar morphing, deformação, dedos extras, objetos duplicados e mudanças inexplicáveis de cenário',
    ],
  })

  return {
    id: `${product.id}-video-direction-v${version}`,
    strategyId: `${product.id}-${plan.formatId}-${plan.objectiveSlug}`,
    storyboardId: `${product.id}-storyboard-${plan.formatId}`,
    providerId: DEFAULT_VIDEO_PROVIDER,
    model: DEFAULT_VIDEO_MODEL,
    task: videoTasks.imageToVideo,
    aspectRatio: budgetProfile.aspectRatio,
    resolution: budgetProfile.resolution,
    duration: plan.duration,
    audioMode: DEFAULT_VIDEO_AUDIO_MODE,
    budgetProfile: budgetProfile.id,
    version,
    prompt,
    storyboard,
    promptVersion: createPromptVersion({
      templateId: 'ugc-video-storyboard',
      version,
      variables: {
        productId: product.id,
        formatId: plan.formatId,
        objective: plan.objective,
        version,
      },
      renderedPrompt: prompt,
      provider: DEFAULT_VIDEO_PROVIDER,
    }),
  }
}
