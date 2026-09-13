import { beforeEach, describe, expect, it } from 'vitest'
import { AI_CREDIT_COSTS, consumeAiCredits, consumeMediaCredits, getAiCreditBalance, getCreditCatalog, getMediaCreditCost, refundAiCredits, refundMediaCredits, resetAiCredits, resetAiCreditsForTests } from './aiCredits.js'

describe('aiCredits', () => {
  beforeEach(() => resetAiCreditsForTests())

  it('reserva o custo correto e reduz o saldo', () => {
    const userId = 'test-user'
    const before = getAiCreditBalance(userId)
    const result = consumeAiCredits(userId, 'creative')
    expect(result.cost).toBe(AI_CREDIT_COSTS.creative)
    expect(result.balance).toBe(before - AI_CREDIT_COSTS.creative)
  })

  it('bloqueia consumo quando não há créditos suficientes', () => {
    const userId = 'test-user'
    resetAiCredits(userId, AI_CREDIT_COSTS.videoScript * 2)
    consumeAiCredits(userId, 'videoScript')
    consumeAiCredits(userId, 'videoScript')
    expect(() => consumeAiCredits(userId, 'videoScript')).toThrow(/créditos/i)
  })

  it('devolve créditos quando uma execução falha', () => {
    const userId = 'test-user'
    const before = getAiCreditBalance(userId)
    const reservation = consumeAiCredits(userId, 'quality')
    refundAiCredits(reservation.userId, 'quality')
    expect(getAiCreditBalance(userId)).toBe(before)
  })

  it('usa um catálogo único para imagem e vídeo', () => {
    expect(getMediaCreditCost('image')).toBe(5)
    expect(getMediaCreditCost('video', { durationSeconds: 8 })).toBe(80)
    expect(getMediaCreditCost('video', { durationSeconds: 8, voice: true })).toBe(82)
    expect(getCreditCatalog().map(item => item.id)).toEqual(['image', 'video-silent', 'video-voice', 'ai'])
  })

  it('cobra e devolve o custo de uma mídia', () => {
    const userId = 'media-user'
    const before = getAiCreditBalance(userId)
    const reservation = consumeMediaCredits(userId, 'video', { durationSeconds: 8, voice: true })
    expect(reservation.cost).toBe(82)
    expect(getAiCreditBalance(userId)).toBe(before - 82)
    refundMediaCredits(userId, 'video', { durationSeconds: 8, voice: true })
    expect(getAiCreditBalance(userId)).toBe(before)
  })
})
