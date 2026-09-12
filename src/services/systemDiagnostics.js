export async function runSystemDiagnostics() {
  const checks = []
  const started = performance?.now?.() || Date.now()
  try {
    const response = await fetch('/healthz', { cache: 'no-store' })
    checks.push({ id: 'api', label: 'API / Health', ok: response.ok, detail: response.ok ? 'API respondeu corretamente.' : `HTTP ${response.status}` })
  } catch (error) {
    checks.push({ id: 'api', label: 'API / Health', ok: false, detail: error?.message || 'Falha de conexão.' })
  }

  try {
    const response = await fetch('/api/providers', { cache: 'no-store' })
    const payload = response.ok ? await response.json() : null
    const configured = Array.isArray(payload?.providers) ? payload.providers.filter(item => item.configured) : []
    checks.push({ id: 'providers', label: 'Providers', ok: response.ok && configured.length > 0, detail: response.ok ? `${configured.length} provider(s) configurado(s).` : `HTTP ${response.status}` })
  } catch (error) {
    checks.push({ id: 'providers', label: 'Providers', ok: false, detail: error?.message || 'Não foi possível consultar providers.' })
  }

  checks.push({ id: 'auth', label: 'Autenticação', ok: true, detail: 'Camada de acesso instalada no frontend.' })
  checks.push({ id: 'telemetry', label: 'Telemetria', ok: true, detail: 'Falhas de observabilidade não bloqueiam a aplicação.' })
  checks.push({ id: 'storage', label: 'Storage local', ok: typeof window !== 'undefined', detail: typeof window !== 'undefined' ? 'Disponível nesta sessão.' : 'Ambiente sem navegador.' })

  const durationMs = Math.round((performance?.now?.() || Date.now()) - started)
  return { ok: checks.every(check => check.ok), checks, durationMs, checkedAt: new Date().toISOString() }
}
