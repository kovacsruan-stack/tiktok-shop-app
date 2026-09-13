import { beforeEach, describe, expect, it } from 'vitest'
import { AI_CREDIT_COSTS, consumeAiCredits, getAiCreditBalance, refundAiCredits, resetAiCredits, resetAiCreditsForTests } from './aiCredits.js'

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
})
