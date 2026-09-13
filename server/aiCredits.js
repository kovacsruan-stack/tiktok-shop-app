const DEFAULT_CREDITS = Number(process.env.DEFAULT_AI_CREDITS || 50)
const MAX_CREDITS = Number(process.env.MAX_AI_CREDITS || 100000)
const balances = new Map()

const TASK_COSTS = Object.freeze({
  productResearch: 2,
  creative: 3,
  model: 2,
  quality: 4,
  copy: 2,
  videoScript: 3,
  performance: 2,
  copilot: 1,
  knowledge: 2,
})

function normalizeUserId(userId) {
  const value = String(userId || '').trim()
  return value && value !== 'anonymous' ? value.slice(0, 160) : 'anonymous'
}

export function getAiTaskCost(task) {
  return TASK_COSTS[task] || 1
}

export function getAiCredits(userId = 'anonymous') {
  const id = normalizeUserId(userId)
  if (!balances.has(id)) balances.set(id, Math.min(DEFAULT_CREDITS, MAX_CREDITS))
  return { userId: id, credits: balances.get(id) }
}

export const getAiCreditBalance = (userId = 'anonymous') => getAiCredits(userId).credits

export function consumeAiCredits(userId, task) {
  const id = normalizeUserId(userId)
  const current = getAiCredits(id).credits
  const cost = getAiTaskCost(task)
  if (current < cost) {
    throw Object.assign(new Error('Créditos de IA insuficientes para esta tarefa.'), { code: 'AI_CREDITS_INSUFFICIENT', status: 402, requiredCredits: cost, availableCredits: current })
  }
  const remaining = current - cost
  balances.set(id, remaining)
  return { userId: id, task, cost, remaining, balance: remaining }
}

export function refundAiCredits(userId, task) {
  const id = normalizeUserId(userId)
  const current = getAiCredits(id).credits
  const refunded = Math.min(MAX_CREDITS, current + getAiTaskCost(task))
  balances.set(id, refunded)
  return { userId: id, task, refunded: getAiTaskCost(task), credits: refunded }
}

export function resetAiCredits(userId, credits = DEFAULT_CREDITS) {
  const id = normalizeUserId(userId)
  const value = Math.max(0, Math.min(MAX_CREDITS, Number(credits) || 0))
  balances.set(id, value)
  return { userId: id, credits: value }
}

export function resetAiCreditsForTests() {
  balances.clear()
}

export const AI_CREDIT_COSTS = TASK_COSTS
