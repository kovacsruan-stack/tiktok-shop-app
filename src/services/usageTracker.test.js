import { describe, expect, it } from 'vitest'
import { estimateAction, estimateImageCost, estimateVideoCost } from './usageTracker'

describe('usageTracker', () => {
  it('mantém o custo estimado de imagem alinhado ao catálogo', () => {
    expect(Math.round(estimateImageCost('medium', '1024x1536') * 100)).toBe(4)
  })

  it('calcula vídeo por segundo', () => {
    expect(Math.round(estimateVideoCost(8) * 100)).toBe(80)
    expect(Math.round(estimateAction('video', { seconds: 8 }) * 100)).toBe(80)
  })

  it('permite somar detalhes de custo sem alterar a regra base', () => {
    expect(estimateAction('image', { quality: 'medium', size: '1024x1536' })).toBe(estimateImageCost('medium', '1024x1536'))
  })
})
