import { CONTENT_PIPELINE_STAGES } from './contentPipeline'

// Compatibility layer: the creation screen still uses the legacy 1..5 internal
// currentStep while the product pipeline has 6 canonical stages.
export const LEGACY_STEP_TO_PIPELINE_STAGE = Object.freeze({
  1: 'strategy',
  2: 'strategy',
  3: 'image',
  4: 'video',
  5: 'video',
})

export function getPipelineStageForLegacyStep(currentStep = 1, { storyboardApproved = false, videoApproved = false, copyReady = false } = {}) {
  if (copyReady || videoApproved) return 'copy'
  if (storyboardApproved) return 'video'
  return LEGACY_STEP_TO_PIPELINE_STAGE[currentStep] || 'strategy'
}

export function getPipelineWorkflow(currentStep = 1, state = {}) {
  const currentStageId = getPipelineStageForLegacyStep(currentStep, state)
  const currentIndex = Math.max(0, CONTENT_PIPELINE_STAGES.findIndex(stage => stage.id === currentStageId))

  return CONTENT_PIPELINE_STAGES.map((stage, index) => ({
    ...stage,
    status: index < currentIndex ? 'complete' : index === currentIndex ? 'working' : 'pending',
  }))
}
