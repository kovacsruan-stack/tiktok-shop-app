import { recordAiUsage } from './aiCostCenter.js'

const DEFAULT_POLICY = {
  productResearch: 'gemini',
  creative: 'gemini',
  copilot: 'openai',
  quality: 'openai',
  performance: 'gemini',
  knowledge: 'gemini',
  default: 'openai',
}

function configured(provider, availableProviders) {
  if (availableProviders && typeof availableProviders === 'object') return Boolean(availableProviders[provider])
  if (provider === 'gemini') return Boolean(process.env.GEMINI_API_KEY)
  if (provider === 'openai') return Boolean(process.env.OPENAI_API_KEY)
  return false
}

export function selectAiProvider(task = 'default', complexity = 'medium', policy = {}, availableProviders) {
  const preferred = policy[task] || DEFAULT_POLICY[task] || DEFAULT_POLICY.default
  if (complexity === 'high' && configured('openai', availableProviders)) return 'openai'
  if (configured(preferred, availableProviders)) return preferred
  const fallback = preferred === 'gemini' ? 'openai' : 'gemini'
  return configured(fallback, availableProviders) ? fallback : preferred
}

export function getAiProviderOrder(task = 'default', complexity = 'medium', policy = {}, availableProviders) {
  const first = selectAiProvider(task, complexity, policy, availableProviders)
  const second = first === 'gemini' ? 'openai' : 'gemini'
  return [first, second]
}

export async function runWithAiFallback({ task = 'default', complexity = 'medium', policy, availableProviders, runners = {}, userId = 'anonymous' }) {
  const order = getAiProviderOrder(task, complexity, policy, availableProviders)
  let lastError
  for (const provider of order) {
    const runner = runners[provider]
    if (typeof runner !== 'function') continue
    try {
      const result = await runner()
      recordAiUsage({ userId, task, provider, model: result?.model || '', usage: result?.usage || {}, result: 'success', metadata: { attemptedProviders: order.slice(0, order.indexOf(provider) + 1) } })
      return { ...result, provider, attemptedProviders: order.slice(0, order.indexOf(provider) + 1) }
    } catch (error) {
      lastError = error
      recordAiUsage({ userId, task, provider, model: error?.model || '', usage: error?.usage || {}, result: 'error', metadata: { status: error?.status || 0, code: error?.code || '' } })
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
