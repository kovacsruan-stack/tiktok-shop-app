const COST_RATES = {
  gemini: {
    inputPerMillionTokens: Number(process.env.GEMINI_INPUT_COST_PER_MILLION || 0),
    outputPerMillionTokens: Number(process.env.GEMINI_OUTPUT_COST_PER_MILLION || 0),
  },
  openai: {
    inputPerMillionTokens: Number(process.env.OPENAI_INPUT_COST_PER_MILLION || 0),
    outputPerMillionTokens: Number(process.env.OPENAI_OUTPUT_COST_PER_MILLION || 0),
  },
}

const MAX_RECORDS = 5000
const records = []

function tokenValue(usage = {}) {
  const inputTokens = Number(usage.inputTokens ?? usage.promptTokens ?? 0)
  const outputTokens = Number(usage.outputTokens ?? usage.completionTokens ?? 0)
  return {
    inputTokens,
    outputTokens,
    totalTokens: Number(usage.totalTokens ?? inputTokens + outputTokens),
  }
}

export function estimateAiCost(provider, usage = {}, rates = COST_RATES) {
  const tokens = tokenValue(usage)
  const rate = rates[provider] || { inputPerMillionTokens: 0, outputPerMillionTokens: 0 }
  const cost = (tokens.inputTokens / 1_000_000) * Number(rate.inputPerMillionTokens || 0)
    + (tokens.outputTokens / 1_000_000) * Number(rate.outputPerMillionTokens || 0)
  return Number(cost.toFixed(8))
}

export function assertAiBudget(provider, usage = {}, options = {}) {
  const estimatedCost = estimateAiCost(provider, usage, options.rates || COST_RATES)
  const limit = Number(options.maxCost ?? process.env.AI_MAX_ESTIMATED_COST_PER_REQUEST ?? 0)
  if (limit > 0 && estimatedCost > limit) {
    const error = new Error('Requisição de IA bloqueada pelo limite de custo configurado.')
    error.code = 'AI_COST_LIMIT'
    error.status = 429
    error.estimatedCost = estimatedCost
    error.limit = limit
    throw error
  }
  return { allowed: true, estimatedCost, limit: limit || null }
}

export function recordAiUsage({ userId = 'anonymous', task = 'default', provider = 'unknown', model = '', usage = {}, result = 'success', metadata = {} } = {}) {
  const tokens = tokenValue(usage)
  const record = {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    task,
    provider,
    model,
    ...tokens,
    estimatedCost: estimateAiCost(provider, tokens),
    result,
    metadata,
    createdAt: new Date().toISOString(),
  }
  records.push(record)
  if (records.length > MAX_RECORDS) records.splice(0, records.length - MAX_RECORDS)
  return record
}

export function listAiUsage(filters = {}) {
  return records.filter((record) => {
    if (filters.provider && record.provider !== filters.provider) return false
    if (filters.task && record.task !== filters.task) return false
    if (filters.userId && record.userId !== filters.userId) return false
    if (filters.result && record.result !== filters.result) return false
    return true
  })
}

export function summarizeAiUsage(filters = {}) {
  const items = listAiUsage(filters)
  return items.reduce((summary, item) => {
    summary.requests += 1
    summary.inputTokens += item.inputTokens
    summary.outputTokens += item.outputTokens
    summary.totalTokens += item.totalTokens
    summary.estimatedCost += item.estimatedCost
    summary.byProvider[item.provider] = (summary.byProvider[item.provider] || 0) + item.estimatedCost
    summary.byTask[item.task] = (summary.byTask[item.task] || 0) + item.estimatedCost
    return summary
  }, { requests: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, estimatedCost: 0, byProvider: {}, byTask: {} })
}

export function clearAiUsage() {
  records.length = 0
}

export { COST_RATES }
