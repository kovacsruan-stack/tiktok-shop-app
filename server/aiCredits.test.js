import { describe, expect, it } from 'vitest'
import { canSpendCredits, createCreditAccount, spendCredits } from './aiCredits.js'

describe('aiCredits', () => {
  it('controla saldo e bloqueia gasto acima do limite', () => {
    const account = createCreditAccount({ credits: 10 })
    expect(canSpendCredits(account, 6)).toBe(true)
    const next = spendCredits(account, 6)
    expect(next.balance).toBe(4)
    expect(() => spendCredits(next, 5)).toThrowError('Créditos de IA insuficientes.')
  })
})
