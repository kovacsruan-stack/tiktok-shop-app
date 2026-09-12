const STORAGE_KEY = 'achados-em-1-min:audit-log'
const MAX_ITEMS = 200

function read() {
  if (typeof window === 'undefined') return []
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(value) ? value : [] } catch { return [] }
}

export function recordAudit(action, metadata = {}) {
  const entry = { id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, action: String(action).slice(0, 120), metadata: sanitize(metadata), createdAt: new Date().toISOString() }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...read(), entry].slice(-MAX_ITEMS))) } catch { /* non-critical */ }
  return entry
}

function sanitize(value) {
  if (!value || typeof value !== 'object') return {}
  const blocked = /key|token|secret|password|authorization|credential|payload|body/i
  return Object.fromEntries(Object.entries(value).filter(([key]) => !blocked.test(key)).slice(0, 20))
}

export function listAuditLog() { return read().reverse() }
export function clearAuditLog() { try { localStorage.removeItem(STORAGE_KEY) } catch { /* non-critical */ } }
