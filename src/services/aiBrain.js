import { estimateTextCost, recordUsage } from './usageTracker'

const ACTIONS = {
  '/api/ai/product': 'product',
  '/api/ai/creative': 'creative',
  '/api/ai/model': 'model',
  '/api/ai/quality': 'quality',
  '/api/ai/copy': 'copy',
  '/api/ai/video-script': 'videoScript',
  '/api/ai/performance': 'performance',
  '/api/ai/copilot': 'copilot',
  '/api/ai/knowledge': 'knowledge',
}

async function request(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error?.message || 'A IA não conseguiu concluir esta etapa.')
  }

  const action = ACTIONS[path]
  const result = payload?.intelligence || payload?.plan || payload?.selection || payload?.quality || payload?.copy || payload?.script || payload?.analysis || payload?.copilot || payload?.knowledge
  const usage = result?.usage
  if (action && usage) {
    const inputTokens = Number(usage.inputTokens || 0)
    const outputTokens = Number(usage.outputTokens || 0)
    const isKnowledge = action === 'knowledge'
    const searchCalls = action === 'product' ? 1 : 0
    const tokenCost = estimateTextCost(inputTokens, outputTokens)
    const toolCost = isKnowledge ? 0.0025 : searchCalls * 0.01
    recordUsage({
      action,
      provider: 'openai',
      costUsd: tokenCost + toolCost,
      estimated: false,
      details: {
        inputTokens,
        outputTokens,
        totalTokens: Number(usage.totalTokens || inputTokens + outputTokens),
        cachedInputTokens: Number(usage.cachedInputTokens || 0),
        requestId: result?.requestId || '',
        model: result?.model || '',
        toolCostUsd: toolCost,
      },
    })
  }

  return payload
}

export const aiBrain = {
  product: (product, query = '') => request('/api/ai/product', { product, query }),
  creative: (product, model, objective, localPlan = {}) => request('/api/ai/creative', { product, model, objective, localPlan }),
  model: (product, models, objective) => request('/api/ai/model', { product, models, objective }),
  quality: (image, product, model, plan) => request('/api/ai/quality', { image, product, model, plan }),
  copy: (product, plan, performance) => request('/api/ai/copy', { product, plan, performance }),
  videoScript: (product, plan, copy) => request('/api/ai/video-script', { product, plan, copy }),
  performance: (results, contents) => request('/api/ai/performance', { results, contents }),
  copilot: (message, context, knowledge) => request('/api/ai/copilot', { message, context, knowledge }),
  knowledge: query => request('/api/ai/knowledge', { query }),
}
