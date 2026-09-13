import { describe, expect, it } from 'vitest'
import { getPipelineStageForLegacyStep, getPipelineWorkflow, getUserPipelineWorkflow, getPipelineUserProgress } from './pipelineWorkflow'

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

  it('keeps the model stage internal while preserving the canonical pipeline', () => {
    const workflow = getPipelineWorkflow(3)
    expect(workflow).toHaveLength(6)
    expect(workflow.map(stage => stage.id)).toEqual(['product', 'model', 'strategy', 'image', 'video', 'copy'])
    expect(workflow.filter(stage => stage.status === 'working').map(stage => stage.id)).toEqual(['image'])
    expect(workflow.filter(stage => stage.status === 'complete').map(stage => stage.id)).toEqual(['product', 'model', 'strategy'])
  })

  it('returns the compact five-stage flow for the user', () => {
    const workflow = getUserPipelineWorkflow(3)
    expect(workflow.map(stage => stage.id)).toEqual(['product', 'strategy', 'image', 'video', 'copy'])
    expect(workflow.filter(stage => stage.status === 'working').map(stage => stage.id)).toEqual(['image'])
  })

  it('uses user-friendly progress copy without exposing model/provider concepts', () => {
    expect(getPipelineUserProgress('strategy')).toEqual({ completed: 1, total: 5, label: '2 de 5', title: 'A IA prepara a estratégia' })
    expect(getPipelineUserProgress('image').title).toBe('Aprove a imagem')
    expect(getPipelineUserProgress('copy').title).toBe('Finalize para publicar')
  })
})
