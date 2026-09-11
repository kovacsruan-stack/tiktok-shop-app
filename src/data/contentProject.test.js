import { describe, expect, it } from 'vitest'
import { createContentProject, getProjectStage, projectStages } from './contentProject'

describe('ContentProject', () => {
  const product = { id: 'p1', name: 'Produto teste', category: 'Casa', source: 'manual' }
  const plan = {
    formatId: 'ugc',
    formatLabel: 'UGC vertical',
    objective: 'Vender',
    hook: 'Hook',
    cta: 'CTA',
    duration: '15s',
    sceneCount: 2,
    budgetLabel: 'Equilibrado',
    rationale: 'Teste',
    action: 'Demonstrar',
    environment: 'Casa',
    videoStrategy: { audioLabel: 'Com áudio' },
    visualApproach: { style: 'Natural' },
  }

  it('creates a single project envelope linking the creation stages', () => {
    const project = createContentProject({
      workspaceId: 'w1',
      product,
      model: { id: 'm1', name: 'Modelo 1' },
      plan,
      analysis: { audience: 'Adultos' },
      concept: { id: 'c1', scene: 'Cozinha' },
      image: { id: 'i1' },
      storyboard: [{ id: 'scene-1' }],
      video: { id: 'v1' },
      copy: { caption: 'Teste' },
      results: { views: 10 },
    })

    expect(project.id).toMatch(/^project-p1-/)
    expect(project.product.id).toBe('p1')
    expect(project.model.id).toBe('m1')
    expect(project.strategy.formatId).toBe('ugc')
    expect(project.creative.image.id).toBe('i1')
    expect(project.video.id).toBe('v1')
    expect(project.currentStage).toBe('content')
    expect(project.timeline.map(item => item.stage)).toEqual(['product', 'strategy', 'creative', 'storyboard', 'video'])
    expect(projectStages).toContain('results')
  })

  it('derives the current stage from the strongest completed asset', () => {
    expect(getProjectStage({ strategy: {} })).toBe('strategy')
    expect(getProjectStage({ creative: { image: {} } })).toBe('creative')
    expect(getProjectStage({ storyboard: [{}] })).toBe('storyboard')
    expect(getProjectStage({ video: {} })).toBe('content')
  })
})
