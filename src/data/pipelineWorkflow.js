import { CONTENT_PIPELINE_STAGES } from './contentPipeline'

// Compatibility layer: the app still uses its legacy 1..5 creation state,
// while the canonical pipeline keeps the internal model decision explicit.
export const LEGACY_STEP_TO_PIPELINE_STAGE = Object.freeze({
  1: 'product',
  2: 'strategy',
  3: 'image',
  4: 'video',
  5: 'video',
})

// User-facing creation flow. The model stage remains internal to the AI
// pipeline so the user is not forced through an artificial extra screen.
export const USER_PIPELINE_STAGE_IDS = Object.freeze([
  'product',
  'strategy',
  'image',
  'video',
  'copy',
])

export function getPipelineStageForLegacyStep(currentStep = 1, {
  productSelected = false,
  strategyApproved = false,
  storyboardApproved = false,
  videoApproved = false,
  copyReady = false,
} = {}) {
  if (copyReady || videoApproved) return 'copy'
  if (storyboardApproved || currentStep >= 4) return 'video'
  if (strategyApproved || currentStep >= 3) return 'image'
  if (productSelected || currentStep >= 2) return 'strategy'
  return 'product'
}

export function getPipelineWorkflow(currentStep = 1, state = {}) {
  const currentStageId = getPipelineStageForLegacyStep(currentStep, state)
  const currentIndex = Math.max(0, CONTENT_PIPELINE_STAGES.findIndex(stage => stage.id === currentStageId))

  return CONTENT_PIPELINE_STAGES.map((stage, index) => ({
    ...stage,
    status: index < currentIndex ? 'complete' : index === currentIndex ? 'working' : 'pending',
  }))
}

export function getUserPipelineWorkflow(currentStep = 1, state = {}) {
  const workflow = getPipelineWorkflow(currentStep, state)
  return workflow.filter(stage => USER_PIPELINE_STAGE_IDS.includes(stage.id))
}

export function getPipelineUserProgress(currentStage = 'product') {
  const userIndex = Math.max(0, USER_PIPELINE_STAGE_IDS.indexOf(currentStage))
  const index = userIndex >= 0 ? userIndex : 0
  const total = USER_PIPELINE_STAGE_IDS.length
  const titles = {
    product: 'Escolha o produto',
    strategy: 'A IA prepara a estratégia',
    image: 'Aprove a imagem',
    video: 'Crie o vídeo',
    copy: 'Finalize para publicar',
  }

  return {
    completed: index,
    total,
    label: `${Math.min(index + 1, total)} de ${total}`,
    title: titles[currentStage] || titles.product,
  }
}
