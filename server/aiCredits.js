const DEFAULT_CREDITS = Number(process.env.AI_DEFAULT_CREDITS || 100)

export function createCreditAccount({ id = `acct-${Date.now()}`, credits = DEFAULT_CREDITS } = {}) {
  return { id, balance: Math.max(0, Number(credits) || 0), updatedAt: new Date().toISOString() }
}

export function canSpendCredits(account, amount = 1) {
  return Number(account?.balance || 0) >= Math.max(0, Number(amount) || 0)
}

export function spendCredits(account, amount = 1, metadata = {}) {
  const cost = Math.max(0, Number(amount) || 0)
  if (!canSpendCredits(account, cost)) throw Object.assign(new Error('Créditos de IA insuficientes.'), { code: 'AI_CREDITS_INSUFFICIENT', status: 402 })
  return { ...account, balance: Number(account.balance) - cost, updatedAt: new Date().toISOString(), lastSpend: { amount: cost, metadata, createdAt: new Date().toISOString() } }
}
