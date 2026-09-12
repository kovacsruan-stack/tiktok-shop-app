const STORAGE_KEY = 'achados-em-1-min:engineering-events'
const MAX_EVENTS = 100

function readEvents() {
  if (typeof window === 'undefined') return []
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function writeEvents(events) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events.slice(-MAX_EVENTS)))
  } catch {
    // Telemetry must never break the application.
  }
}

export function recordEngineeringEvent(event) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    ...event,
  }
  writeEvents([...readEvents(), entry])
  return entry
}

export function getEngineeringEvents() {
  return readEvents().sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))
}

export function clearEngineeringEvents() {
  if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
}

export function summarizeEngineeringEvents(events = getEngineeringEvents()) {
  const apiEvents = events.filter(event => event.type === 'api')
  const successful = apiEvents.filter(event => event.status >= 200 && event.status < 400).length
  const failed = apiEvents.filter(event => event.status >= 400 || event.error).length
  const latencyValues = apiEvents.map(event => Number(event.durationMs)).filter(Number.isFinite)
  const avgLatency = latencyValues.length ? Math.round(latencyValues.reduce((sum, value) => sum + value, 0) / latencyValues.length) : 0
  return {
    totalRequests: apiEvents.length,
    successful,
    failed,
    successRate: apiEvents.length ? Math.round((successful / apiEvents.length) * 100) : 100,
    avgLatency,
  }
}

export function installEngineeringTelemetry() {
  if (typeof window === 'undefined' || window.__achadosEngineeringTelemetryInstalled) return () => {}
  window.__achadosEngineeringTelemetryInstalled = true
  const originalFetch = window.fetch.bind(window)
  window.fetch = async (...args) => {
    const request = args[0]
    const url = typeof request === 'string' ? request : request?.url || ''
    const method = typeof request === 'string' ? (args[1]?.method || 'GET') : (request?.method || 'GET')
    const isApi = url.startsWith('/api/') || url.includes('/api/') || url.endsWith('/healthz')
    const started = performance.now()
    try {
      const response = await originalFetch(...args)
      if (isApi) {
        const pathname = (() => { try { return new URL(url, window.location.origin).pathname } catch { return url } })()
        recordEngineeringEvent({ type: 'api', method: String(method).toUpperCase(), path: pathname, status: response.status, durationMs: Math.round(performance.now() - started) })
      }
      return response
    } catch (error) {
      if (isApi) {
        const pathname = (() => { try { return new URL(url, window.location.origin).pathname } catch { return url } })()
        recordEngineeringEvent({ type: 'api', method: String(method).toUpperCase(), path: pathname, status: 0, durationMs: Math.round(performance.now() - started), error: error?.message || 'Network error' })
      }
      throw error
    }
  }
  return () => { window.fetch = originalFetch; delete window.__achadosEngineeringTelemetryInstalled }
}
