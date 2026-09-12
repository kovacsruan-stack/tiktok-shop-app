const STORAGE_KEY = 'achados-em-1-min:production-history'
const MAX_RECORDS = 100

function read() {
  if (typeof window === 'undefined') return []
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch { return [] }
}

function write(records) {
  if (typeof window === 'undefined') return
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(-MAX_RECORDS))) } catch { /* non-critical */ }
}

export function listProductionHistory() { return read().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))) }

export function saveProduction(record = {}) {
  const now = new Date().toISOString()
  const id = record.id || `production-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const next = { ...record, id, version: Number(record.version || 0) + 1, createdAt: record.createdAt || now, updatedAt: now }
  const records = read().filter(item => item.id !== id)
  records.push(next)
  write(records)
  return next
}

export function removeProduction(id) { write(read().filter(item => item.id !== id)) }
export function clearProductionHistory() { write([]) }
export function countProductionHistory() { return read().length }
