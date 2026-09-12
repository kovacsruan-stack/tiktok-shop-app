import fs from 'node:fs/promises'
import path from 'node:path'

const dataDir = path.resolve(process.env.ENGINEERING_DATA_DIR || '.data')
const filePath = path.join(dataDir, 'engineering-metrics.json')
const MAX_EVENTS = 1000
let writeQueue = Promise.resolve()

async function readStore() {
  try { return JSON.parse(await fs.readFile(filePath, 'utf8')) } catch (error) { if (error?.code === 'ENOENT') return { events: [], audit: [] }; throw error }
}
async function writeStore(store) { await fs.mkdir(dataDir, { recursive: true }); await fs.writeFile(filePath, JSON.stringify(store), 'utf8') }
function sanitize(event = {}) { return { method: String(event.method || '').slice(0, 12), path: String(event.path || '').slice(0, 160), status: Number(event.status) || 0, durationMs: Math.max(0, Number(event.durationMs) || 0), provider: String(event.provider || '').slice(0, 40), error: Boolean(event.error), createdAt: event.createdAt || new Date().toISOString() } }
async function mutateStore(mutator) {
  const operation = writeQueue.catch(() => undefined).then(async () => {
    const store = await readStore()
    const next = await mutator(store)
    await writeStore(next)
  })
  writeQueue = operation
  return operation
}

export function recordEngineeringMetric(event) {
  return mutateStore(store => ({ ...store, events: [...(store.events || []), sanitize(event)].slice(-MAX_EVENTS) }))
}

export function recordEngineeringAudit(action, metadata = {}) {
  return mutateStore(store => {
    const safe = Object.fromEntries(Object.entries(metadata || {}).filter(([key]) => !/key|token|secret|password|authorization|credential|payload|body/i.test(key)).slice(0, 20))
    return { ...store, audit: [...(store.audit || []), { action: String(action).slice(0, 120), metadata: safe, createdAt: new Date().toISOString() }].slice(-MAX_EVENTS) }
  })
}

export async function getEngineeringMetrics() {
  const store = await readStore()
  const events = Array.isArray(store.events) ? store.events : []
  const successful = events.filter(item => item.status > 0 && item.status < 400).length
  const failed = events.filter(item => item.status >= 400 || item.error).length
  const totalDuration = events.reduce((sum, item) => sum + (Number(item.durationMs) || 0), 0)
  return { totalRequests: events.length, successful, failed, successRate: events.length ? Math.round((successful / events.length) * 100) : 100, avgLatency: events.length ? Math.round(totalDuration / events.length) : 0, events: events.slice(-100), audit: (store.audit || []).slice(-100) }
}
