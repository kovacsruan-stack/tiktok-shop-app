const DEFAULT_POLICY = {
  productResearch: 'gemini',
  creative: 'gemini',
  copilot: 'openai',
  quality: 'openai',
  performance: 'gemini',
  knowledge: 'gemini',
  default: 'openai',
}

function configured(provider) {
  if (provider === 'gemini') return Boolean(process.env.GEMINI_API_KEY)
  if (provider === 'openai') return Boolean(process.env.OPENAI_API_KEY)
  return false
}

export function selectAiProvider(task = 'default', complexity = 'medium', policy = {}) {
  const preferred = policy[task] || DEFAULT_POLICY[task] || DEFAULT_POLICY.default
  if (complexity === 'high' && configured('openai')) return 'openai'
  if (configured(preferred)) return preferred
  const fallback = preferred === 'gemini' ? 'openai' : 'gemini'
  return configured(fallback) ? fallback : preferred
}

export function getAiProviderOrder(task = 'default', complexity = 'medium', policy = {}) {
  const first = selectAiProvider(task, complexity, policy)
  const second = first === 'gemini' ? 'openai' : 'gemini'
  return [first, second]
}

export async function runWithAiFallback({ task = 'default', complexity = 'medium', policy, runners = {} }) {
  const order = getAiProviderOrder(task, complexity, policy)
  let lastError
  for (const provider of order) {
    const runner = runners[provider]
    if (typeof runner !== 'function') continue
    try {
      const result = await runner()
      return { ...result, provider, attemptedProviders: order.slice(0, order.indexOf(provider) + 1) }
    } catch (error) {
      lastError = error
    }
  }
  throw lastError || Object.assign(new Error('Nenhum provider de IA disponível.'), { code: 'AI_PROVIDER_UNAVAILABLE', status: 503 })
}

export function normalizeAiResult(result = {}, provider = 'unknown') {
  return {
    ...result,
    provider,
    usage: result.usage || { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
    requestId: result.requestId || '',
  }
}

export { DEFAULT_POLICY }
