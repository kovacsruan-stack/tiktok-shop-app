const STORAGE_KEY = 'production-history-v1'
const MAX_RECORDS = 100
let memoryRecords = []

function read() {
  if (typeof window === 'undefined') return memoryRecords
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function write(records) {
  const next = records.slice(0, MAX_RECORDS)
  memoryRecords = next
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

export function listProductionHistory() {
  return read()
}

export function saveProductionVersion({ productionId, productName, type, input, result, status = 'Em produção' }) {
  const records = read()
  const versions = records.filter(item => item.productionId === productionId)
  const version = versions.reduce((max, item) => Math.max(max, Number(item.version) || 0), 0) + 1
  const record = {
    id: `${productionId}-v${version}-${Date.now()}`,
    productionId,
    version,
    productName: String(productName || '').trim(),
    type: String(type || 'conteúdo'),
    input: input || null,
    result: result || null,
    status,
    createdAt: new Date().toISOString(),
  }
  write([record, ...records])
  return record
}

export function getProductionVersions(productionId) {
  return read().filter(item => item.productionId === productionId).sort((a, b) => b.version - a.version)
}

export function clearProductionHistory() {
  write([])
}
