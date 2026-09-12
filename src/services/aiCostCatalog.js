const DEFAULTS = {
  openai: { inputPer1M: Number(import.meta.env.VITE_OPENAI_INPUT_COST || 0), outputPer1M: Number(import.meta.env.VITE_OPENAI_OUTPUT_COST || 0) },
  google: { inputPer1M: Number(import.meta.env.VITE_GOOGLE_INPUT_COST || 0), outputPer1M: Number(import.meta.env.VITE_GOOGLE_OUTPUT_COST || 0) },
}

export function estimateAiCost({ provider = 'openai', inputTokens = 0, outputTokens = 0, rates = DEFAULTS[provider] || {} } = {}) {
  const input = Number(inputTokens) || 0
  const output = Number(outputTokens) || 0
  const inputPer1M = Number(rates.inputPer1M) || 0
  const outputPer1M = Number(rates.outputPer1M) || 0
  return Number(((input / 1_000_000) * inputPer1M + (output / 1_000_000) * outputPer1M).toFixed(6))
}

export function formatAiCost(value) {
  const amount = Number(value) || 0
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

export function summarizeAiCosts(events = []) {
  return events.reduce((summary, event) => {
    const cost = Number(event.cost) || 0
    const provider = event.provider || 'unknown'
    summary.total += cost
    summary.byProvider[provider] = (summary.byProvider[provider] || 0) + cost
    summary.requests += 1
    return summary
  }, { total: 0, requests: 0, byProvider: {} })
}
