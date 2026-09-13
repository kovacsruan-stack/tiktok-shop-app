const DEFAULT_RATES = {
  openai: { input: Number(process.env.OPENAI_INPUT_USD_PER_1M || 0), output: Number(process.env.OPENAI_OUTPUT_USD_PER_1M || 0) },
  gemini: { input: Number(process.env.GEMINI_INPUT_USD_PER_1M || 0), output: Number(process.env.GEMINI_OUTPUT_USD_PER_1M || 0) },
}

export function estimateAiCost({ provider = 'unknown', usage = {}, rates = DEFAULT_RATES } = {}) {
  const rate = rates[provider] || { input: 0, output: 0 }
  const inputTokens = Number(usage.inputTokens || usage.promptTokens || 0)
  const outputTokens = Number(usage.outputTokens || usage.completionTokens || 0)
  const inputUsd = inputTokens / 1_000_000 * Number(rate.input || 0)
  const outputUsd = outputTokens / 1_000_000 * Number(rate.output || 0)
  return { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens, inputUsd, outputUsd, totalUsd: inputUsd + outputUsd }
}

export function createAiUsageRecord({ task = 'default', provider = 'unknown', usage = {}, metadata = {}, rates } = {}) {
  return { id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt: new Date().toISOString(), task, provider, ...estimateAiCost({ provider, usage, rates }), metadata }
}
