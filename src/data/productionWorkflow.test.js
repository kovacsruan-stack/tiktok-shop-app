import { afterEach, describe, expect, it } from 'vitest'
import { contentTemplates, getContentTemplate } from './contentTemplates.js'
import { buildStructuredPrompt } from './promptBuilder.js'
import { explainQualityGate } from './qualityGateReasons.js'
import { clearProductionHistory, getProductionVersions, saveProductionVersion } from './productionHistory.js'

afterEach(() => {
  clearProductionHistory()
})

describe('production workflow', () => {
  it('provides the core content templates', () => {
    expect(contentTemplates.length).toBeGreaterThanOrEqual(8)
    expect(getContentTemplate('reel')).toMatchObject({ format: '9:16', objective: 'Viralizar' })
  })

  it('builds a structured prompt from visual choices', () => {
    const prompt = buildStructuredPrompt({
      product: 'Tênis',
      environment: 'academia',
      subject: 'produto em uso',
      lighting: 'natural',
      framing: 'corpo inteiro',
      style: 'comercial',
      action: 'corrida leve',
    })
    expect(prompt).toContain('Produto: Tênis.')
    expect(prompt).toContain('Ambiente: academia.')
    expect(prompt).toContain('Direção visual: comercial.')
  })

  it('explains Quality Gate failures and score', () => {
    const result = explainQualityGate({ prompt: 'curto', concepts: [] })
    expect(result.approved).toBe(false)
    expect(result.score).toBe(0)
    expect(result.failures.length).toBe(5)
  })

  it('increments production versions', () => {
    saveProductionVersion({ productionId: 'p1', productName: 'Produto', type: 'imagem' })
    saveProductionVersion({ productionId: 'p1', productName: 'Produto', type: 'imagem' })
    const versions = getProductionVersions('p1')
    expect(versions.map(item => item.version)).toEqual([2, 1])
  })
})
