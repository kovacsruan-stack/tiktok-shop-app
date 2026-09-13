import { CONTENT_PIPELINE_STAGES } from './contentPipeline'

// Compatibility layer: keeps the existing creation state (1..5) while the
// interface follows the canonical 6-stage content pipeline.
export const LEGACY_STEP_TO_PIPELINE_STAGE = Object.freeze({
  1: 'product',
  2: 'strategy',
  3: 'image',
  4: 'video',
  5: 'video',
})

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
