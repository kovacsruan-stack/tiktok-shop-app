import { describe, expect, it } from 'vitest'
import { calculateOpportunityScore } from '../src/data/opportunityScore'
import { calculateCreativeScore } from '../src/data/creativeScore'
import { calculateCampaignScore } from '../src/data/campaignScore'
import { evaluateCreativeQualityGate } from '../src/data/creativeQualityGate'
import { buildCreativePlan } from '../src/data/creativeDirector'
import { buildCreativeVideoPrompt } from '../src/services/promptEngine'
import { createCampaign, campaignStatuses } from '../src/data/campaignBuilder'
import { createLearningEvent, learningEventTypes } from '../src/services/learningEngine'
import { buildVisualPrompt } from '../src/data/promptLibrary'

const product = {
  id: 'test-product',
  name: 'Mini aspirador',
  category: 'Casa',
  source: 'mock',
  demo: 90,
  aiVideo: 92,
  commercial: 86,
  viral: 80,
  cost: 20,
  saturation: 30,
  problem: 'farelos na mesa',
  audience: 'pessoas praticas',
  benefits: ['limpeza rapida'],
  demonstrations: ['aspirar farelos'],
  useMoments: ['mesa da cozinha'],
}

describe('creative pipeline', () => {
  it('calcula scores em faixa valida', () => {
    const opportunity = calculateOpportunityScore(product)
    const creative = calculateCreativeScore(product)
    const campaign = calculateCampaignScore({ product, opportunityScore: opportunity, creativeScore: creative })

    expect(opportunity.score).toBeGreaterThanOrEqual(0)
    expect(opportunity.score).toBeLessThanOrEqual(100)
    expect(creative.score).toBeGreaterThanOrEqual(0)
    expect(['HIGH', 'MEDIUM', 'LOW']).toContain(creative.tier)
    expect(campaign.score).toBeGreaterThanOrEqual(0)
  })

  it('gera tres estrategias e quality gate', () => {
    const plan = buildCreativePlan(product, 'uso-real')

    expect(plan.strategies).toHaveLength(3)
    expect(plan.selectedStrategy.id).toBe('problem-solution')
    expect(plan.qualityGate.state).toMatch(/READY|REVIEW|BLOCKED/)
    expect(plan.campaignScore.score).toBeGreaterThan(0)
  })

  it('monta prompt a partir do storyboard e DNA', () => {
    const prompt = buildCreativeVideoPrompt({
      product,
      creativeDNA: { productProblem: 'farelos', visualDemo: 'aspirar farelos', visualStyles: ['UGC'] },
      strategy: { recommendedFormat: 'uso-real', angle: 'mostrar resultado' },
      objective: 'Vender',
      storyboard: [{ order: 1, objective: 'hook', action: 'mostrar', visual: 'produto', camera: 'close', movement: 'aproximar' }],
      duration: '4-6s',
      aspectRatio: '9:16',
      audio: 'silent',
    })

    expect(prompt).toContain('Mini aspirador')
    expect(prompt).toContain('farelos')
    expect(prompt).toContain('Cena 1')
  })

  it('inclui modelo e regras de referência no prompt visual', () => {
    const prompt = buildVisualPrompt({
      product,
      model: { name: 'Modelo Lifestyle', references: [{ id: 'ref-1' }], rules: ['preservar identidade'] },
      scene: 'Produto em uso',
    })

    expect(prompt).toContain('Modelo Lifestyle')
    expect(prompt).toContain('1 referência(s) visual(is)')
    expect(prompt).toContain('preservar identidade')
  })

  it('cria campanha em DRAFT e evento estruturado', () => {
    const campaign = createCampaign({ product, strategy: { id: 'strategy-a' }, videoVersion: { id: 'video-v1' }, copy: { version: 1, caption: 'teste' } })
    const event = createLearningEvent(learningEventTypes.campaignCreated, { productId: product.id, campaignId: campaign.id })

    expect(campaign.status).toBe(campaignStatuses.draft)
    expect(campaign.productId).toBe(product.id)
    expect(event.type).toBe('campaign_created')
    expect(event.campaignId).toBe(campaign.id)
  })

  it('bloqueia quality gate de ideia fraca', () => {
    const gate = evaluateCreativeQualityGate({ product: { demo: 10, commercial: 10, viral: 10, cost: 100, saturation: 95 }, strategy: {} })

    expect(gate.state).toBe('BLOCKED')
    expect(gate.canContinue).toBe(false)
  })
})
