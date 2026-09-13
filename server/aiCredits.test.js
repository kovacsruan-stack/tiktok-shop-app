import { beforeEach, describe, expect, it } from 'vitest'
import { AI_CREDIT_COSTS, commitCreditReservation, consumeAiCredits, getAiCreditBalance, getCreditCatalog, getMediaCreditCost, getAuthenticatedPanelUserId, linkCreditReservation, refundAiCredits, refundCreditReservation, reserveMediaCredits, resetAiCredits, resetAiCreditsForTests } from './aiCredits.js'

describe('aiCredits', () => {
  beforeEach(() => resetAiCreditsForTests())

  it('reserva o custo correto e reduz o saldo', () => {
    const userId = 'test-user'
    const before = getAiCreditBalance(userId)
    const { cost, balance } = reserveMediaCredits(userId, 'image')
    expect(cost).toBe(4)
    expect(balance).toBe(before - 4)
  })

  it('bloqueia consumo quando não há créditos suficientes', () => {
    const userId = 'test-user'
    resetAiCredits(userId, AI_CREDIT_COSTS.videoScript * 2)
    expect(() => reserveMediaCredits(userId, 'video', { durationSeconds: 8 })).toThrow(/créditos/i)
  })

  it('devolve créditos quando uma execução de IA falha', () => {
    const userId = 'test-user'
    const before = getAiCreditBalance(userId)
    const reservation = consumeAiCredits(userId, 'quality')
    expect(reservation.cost).toBe(AI_CREDIT_COSTS.quality)
    expect(getAiCreditBalance(userId)).toBe(before - reservation.cost)
    refundAiCredits(reservation.userId, 'quality')
    expect(getAiCreditBalance(userId)).toBe(before)
  })

  it('usa um catálogo único para todas as etapas', () => {
    expect(getMediaCreditCost('image')).toBe(4)
    expect(getMediaCreditCost('video', { durationSeconds: 8 })).toBe(80)
    expect(getMediaCreditCost('video', { durationSeconds: 8, voice: true })).toBe(82)
    expect(getCreditCatalog().map(item => item.id)).toEqual(['product', 'creative', 'model', 'quality', 'copy', 'video-script', 'performance', 'copilot', 'knowledge', 'image', 'video-silent', 'video-voice'])
  })

  it('cobra e devolve o custo de uma mídia', () => {
    const userId = 'media-user'
    resetAiCredits(userId, 200)
    const before = getAiCreditBalance(userId)
    const reservation = reserveMediaCredits(userId, 'video', { durationSeconds: 8, voice: true })
    expect(reservation.cost).toBe(82)
    expect(getAiCreditBalance(userId)).toBe(before - 82)
    refundCreditReservation(reservation.reservationId)
    expect(getAiCreditBalance(userId)).toBe(before)
  })

  it('vincula uma reserva ao interactionId e confirma sem cobrar novamente', () => {
    const userId = 'video-user'
    resetAiCredits(userId, 200)
    const before = getAiCreditBalance(userId)
    const reservation = reserveMediaCredits(userId, 'video', { durationSeconds: 8 })
    linkCreditReservation(reservation.reservationId, 'interaction-123')
    const committed = commitCreditReservation('interaction-123')
    expect(committed.status).toBe('committed')
    expect(getAiCreditBalance(userId)).toBe(before - 80)
  })

  it('deriva a mesma identidade estável do token do painel', () => {
    const first = getAuthenticatedPanelUserId('token-a')
    const second = getAuthenticatedPanelUserId('token-a')
    const other = getAuthenticatedPanelUserId('token-b')
    expect(first).toMatch(/^panel:[a-f0-9]{32}$/)
    expect(second).toBe(first)
    expect(other).not.toBe(first)
  })
})
