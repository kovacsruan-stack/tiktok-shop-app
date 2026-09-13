const MAX_ITEMS = 500

export function createMemoryItem({ type = 'note', key = '', value = null, confidence = 0.5, metadata = {} } = {}) {
  return { id: `memory-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type, key, value, confidence: Math.max(0, Math.min(1, Number(confidence))), metadata, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
}

export function mergeMemory(items = [], item) {
  const list = Array.isArray(items) ? items : []
  const index = item?.key ? list.findIndex(entry => entry.key === item.key && entry.type === item.type) : -1
  if (index < 0) return [...list, item].slice(-MAX_ITEMS)
  const next = [...list]
  next[index] = { ...next[index], ...item, id: next[index].id, createdAt: next[index].createdAt, updatedAt: new Date().toISOString() }
  return next
}

export function findMemory(items = [], query = '') {
  const term = String(query).trim().toLowerCase()
  if (!term) return []
  return items.filter(item => JSON.stringify(item).toLowerCase().includes(term)).sort((a, b) => Number(b.confidence) - Number(a.confidence))
}
