import { describe, expect, it } from 'vitest'
import { getPipelineStageForLegacyStep, getPipelineWorkflow } from './pipelineWorkflow'


describe('pipeline workflow compatibility', () => {
  it('maps the legacy creation steps to the canonical pipeline', () => {
    expect(getPipelineStageForLegacyStep(2)).toBe('strategy')
    expect(getPipelineStageForLegacyStep(3)).toBe('image')
    expect(getPipelineStageForLegacyStep(4)).toBe('video')
    expect(getPipelineStageForLegacyStep(5)).toBe('video')
  })

  it('moves to video after storyboard approval', () => {
    expect(getPipelineStageForLegacyStep(4, { storyboardApproved: true })).toBe('video')
  })

  it('moves to publication after the video is approved or copy is ready', () => {
    expect(getPipelineStageForLegacyStep(5, { videoApproved: true })).toBe('copy')
    expect(getPipelineStageForLegacyStep(5, { copyReady: true })).toBe('copy')
  })

  it('returns all six canonical stages with a single active stage', () => {
    const workflow = getPipelineWorkflow(3)

    expect(workflow).toHaveLength(6)
    expect(workflow.map(stage => stage.id)).toEqual(['product', 'model', 'strategy', 'image', 'video', 'copy'])
    expect(workflow.filter(stage => stage.status === 'working').map(stage => stage.id)).toEqual(['image'])
    expect(workflow.filter(stage => stage.status === 'complete').map(stage => stage.id)).toEqual(['product', 'model', 'strategy'])
  })
})
