const STORAGE_KEY = 'achados-em-1-min:production-history'
const MAX_RECORDS = 100

function storage() { return typeof localStorage !== 'undefined' ? localStorage : null }
function read() { const store = storage(); if (!store) return []; try { const value = JSON.parse(store.getItem(STORAGE_KEY) || '[]'); return Array.isArray(value) ? value : [] } catch { return [] } }
function write(records) { const store = storage(); if (!store) return; try { store.setItem(STORAGE_KEY, JSON.stringify(records.slice(-MAX_RECORDS))) } catch { /* non-critical */ } }
export function listProductionHistory() { return read().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))) }
export function saveProduction(record = {}) {
  const now = new Date().toISOString()
  const id = record.id || `production-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const previous = read().find(item => item.id === id)
  const version = Number(record.version || 0) > 0 ? Number(record.version) : Number(previous?.version || 0) + 1
  const next = { ...record, id, version, createdAt: record.createdAt || previous?.createdAt || now, updatedAt: now }
  write([...read().filter(item => item.id !== id), next])
  return next
}
export function removeProduction(id) { write(read().filter(item => item.id !== id)) }
export function clearProductionHistory() { write([]) }
export function countProductionHistory() { return read().length }
