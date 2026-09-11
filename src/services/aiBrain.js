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
