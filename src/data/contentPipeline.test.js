import { describe, expect, it } from 'vitest'
import { CONTENT_PIPELINE_STAGES, buildPipelineSnapshot, canAdvancePipeline, getPipelineUserProgress } from './contentPipeline'

describe('contentPipeline', () => {
  it('mantém a ordem produto → modelo → estratégia → imagem → vídeo → publicação', () => {
    expect(CONTENT_PIPELINE_STAGES.map(stage => stage.id)).toEqual(['product', 'model', 'strategy', 'image', 'video', 'copy'])
  })

  it('não permite avançar sem produto com imagem real', () => {
    expect(canAdvancePipeline({ stageId: 'product', product: { id: 'p1' }, productImage: '' })).toBe(false)
    expect(canAdvancePipeline({ stageId: 'product', product: { id: 'p1' }, productImage: 'https://example.com/product.jpg' })).toBe(true)
  })

  it('exige aprovação antes das etapas que produzem o próximo artefato', () => {
    expect(canAdvancePipeline({ stageId: 'model', approved: false })).toBe(false)
    expect(canAdvancePipeline({ stageId: 'model', approved: true })).toBe(true)
    expect(canAdvancePipeline({ stageId: 'image', approved: false })).toBe(false)
    expect(canAdvancePipeline({ stageId: 'image', approved: true })).toBe(true)
  })

  it('gera um snapshot sem expor detalhes de provider', () => {
    const snapshot = buildPipelineSnapshot({ currentStage: 'image', product: { id: 'p1', name: 'Produto' }, productImage: 'product.jpg' })
    expect(snapshot.stages).toHaveLength(6)
    expect(snapshot.product).toEqual({ id: 'p1', name: 'Produto', image: 'product.jpg' })
    expect(snapshot).not.toHaveProperty('provider')
  })

  it('mostra progresso simples para o usuário', () => {
    expect(getPipelineUserProgress('video')).toEqual({ completed: 4, total: 6, label: '5 de 6', title: 'Crie o vídeo' })
  })
})
