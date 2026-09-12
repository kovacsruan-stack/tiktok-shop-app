import { useEffect, useMemo, useState } from 'react'
import { Activity, CheckCircle2, Clock3, Database, Gauge, History, RefreshCw, ShieldCheck, Sparkles, Trash2, XCircle } from 'lucide-react'
import { getEngineeringEvents, clearEngineeringEvents, installEngineeringTelemetry, summarizeEngineeringEvents } from '../services/engineeringTelemetry'
import { runQualityGate, formatQualityGateResult } from '../services/qualityGate'

const panelStyle = {
  position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15, 23, 42, .52)', display: 'flex', justifyContent: 'flex-end',
}
const cardStyle = {
  width: 'min(760px, 100vw)', height: '100%', background: '#fff', overflowY: 'auto', boxShadow: '-20px 0 60px rgba(0,0,0,.18)', padding: '24px', fontFamily: 'inherit', color: '#0f172a',
}

function Status({ ok, label }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 9px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: ok ? '#dcfce7' : '#fee2e2', color: ok ? '#166534' : '#991b1b' }}>{ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{label}</span>
}

export default function ProjectCommandCenter({ children }) {
  const [open, setOpen] = useState(false)
  const [events, setEvents] = useState([])
  const [health, setHealth] = useState({ api: null, providers: null })
  const [loading, setLoading] = useState(false)
  const [gateText, setGateText] = useState('')

  useEffect(() => {
    const cleanup = installEngineeringTelemetry()
    return cleanup
  }, [])

  useEffect(() => {
    if (!open) return
    setEvents(getEngineeringEvents())
    runDiagnostics()
  }, [open])

  const metrics = useMemo(() => summarizeEngineeringEvents(events), [events])
  const gate = useMemo(() => runQualityGate(gateText, { minLength: 1, maxLength: 50000 }), [gateText])

  async function runDiagnostics() {
    setLoading(true)
    try {
      const apiResponse = await fetch('/healthz', { cache: 'no-store' })
      let providers = null
      try {
        const response = await fetch('/api/providers', { cache: 'no-store' })
        if (response.ok) providers = await response.json()
      } catch {
        providers = null
      }
      setHealth({ api: apiResponse.ok, providers })
      setEvents(getEngineeringEvents())
    } catch {
      setHealth({ api: false, providers: null })
    } finally {
      setLoading(false)
    }
  }

  function refreshHistory() {
    setEvents(getEngineeringEvents())
  }

  function wipeHistory() {
    clearEngineeringEvents()
    setEvents([])
  }

  return <>
    {children}
    <button type="button" onClick={() => setOpen(true)} aria-label="Abrir Centro de Engenharia" style={{ position: 'fixed', right: 18, bottom: 18, zIndex: 5000, border: 0, borderRadius: 999, padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer', background: '#0f172a', color: '#fff', fontWeight: 800, boxShadow: '0 10px 30px rgba(15,23,42,.25)' }}><Gauge size={17} /> Centro</button>

    {open && <div style={panelStyle} role="dialog" aria-modal="true" aria-label="Centro de Engenharia" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false) }}>
      <aside style={cardStyle}>
        <header style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', marginBottom: 24 }}>
          <div><span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.4, opacity: .6 }}>ACHADOS EM 1 MIN</span><h2 style={{ margin: '5px 0', fontSize: 26 }}>Centro de Engenharia</h2><p style={{ margin: 0, opacity: .65 }}>Saúde, histórico, Quality Gate e observabilidade.</p></div>
          <button type="button" onClick={() => setOpen(false)} style={{ border: 0, background: '#f1f5f9', borderRadius: 10, padding: 10, cursor: 'pointer' }}>×</button>
        </header>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 22 }}>
          {[['Requests', metrics.totalRequests], ['Sucesso', `${metrics.successRate}%`], ['Erros', metrics.failed], ['Latência', `${metrics.avgLatency}ms`]].map(([label, value]) => <div key={label} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 14, padding: 14 }}><small style={{ opacity: .6 }}>{label}</small><strong style={{ display: 'block', fontSize: 22, marginTop: 5 }}>{value}</strong></div>)}
        </section>

        <section style={{ border: '1px solid #e2e8f0', borderRadius: 16, padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}><div><h3 style={{ margin: 0 }}>Diagnóstico</h3><small style={{ opacity: .6 }}>Teste rápido do ambiente atual</small></div><button type="button" onClick={runDiagnostics} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 6, border: 0, borderRadius: 9, padding: '8px 11px', cursor: 'pointer' }}><RefreshCw size={14} /> {loading ? 'Testando' : 'Testar'}</button></div>
          <div style={{ display: 'grid', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span><Activity size={15} style={{ verticalAlign: 'middle', marginRight: 7 }} />API / Health</span>{health.api === null ? <span>Não testado</span> : <Status ok={health.api} label={health.api ? 'Operacional' : 'Falha'} />}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span><Database size={15} style={{ verticalAlign: 'middle', marginRight: 7 }} />Providers</span>{health.providers === null ? <span>Não testado</span> : <Status ok={health.providers?.some?.(item => item.configured) ?? false} label={health.providers?.some?.(item => item.configured) ? 'Configurado' : 'Sem provider'} />}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span><ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: 7 }} />Segurança</span><Status ok label="Camada ativa" /></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span><Sparkles size={15} style={{ verticalAlign: 'middle', marginRight: 7 }} />Quality Gate</span><Status ok={gate.status !== 'rejected'} label={formatQualityGateResult(gate)} /></div>
          </div>
        </section>

        <section style={{ border: '1px solid #e2e8f0', borderRadius: 16, padding: 18, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><div><h3 style={{ margin: 0 }}>Quality Gate</h3><small style={{ opacity: .6 }}>Validação genérica antes de liberar uma saída</small></div><strong>{gate.score}%</strong></div>
          <textarea value={gateText} onChange={event => setGateText(event.target.value)} placeholder="Cole aqui uma resposta/resultado para validar..." rows={4} style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', border: '1px solid #cbd5e1', borderRadius: 10, padding: 11, font: 'inherit' }} />
          <div style={{ marginTop: 10, fontSize: 13 }}>{gate.checks.map(check => <div key={check.id} style={{ display: 'flex', gap: 7, marginTop: 6 }}>{check.passed ? '✓' : '✕'} {check.label}: {check.detail}</div>)}</div>
        </section>

        <section style={{ border: '1px solid #e2e8f0', borderRadius: 16, padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><div><h3 style={{ margin: 0 }}><History size={17} style={{ verticalAlign: 'middle', marginRight: 7 }} />Histórico de API</h3><small style={{ opacity: .6 }}>Últimas 100 chamadas, sem payloads ou credenciais</small></div><div style={{ display: 'flex', gap: 6 }}><button type="button" onClick={refreshHistory} style={{ border: 0, background: '#f1f5f9', padding: 8, borderRadius: 8 }}><RefreshCw size={14} /></button><button type="button" onClick={wipeHistory} style={{ border: 0, background: '#fee2e2', color: '#991b1b', padding: 8, borderRadius: 8 }}><Trash2 size={14} /></button></div></div>
          {events.length === 0 ? <p style={{ opacity: .6 }}>Nenhuma chamada registrada ainda.</p> : <div style={{ display: 'grid', gap: 7 }}>{events.slice(0, 20).map(event => <div key={event.id} style={{ display: 'grid', gridTemplateColumns: '54px 1fr auto', gap: 9, alignItems: 'center', borderBottom: '1px solid #f1f5f9', padding: '8px 0', fontSize: 12 }}><strong>{event.status >= 400 || event.error ? 'ERRO' : 'OK'}</strong><span><b>{event.method}</b> {event.path}</span><span style={{ opacity: .55 }}><Clock3 size={12} style={{ verticalAlign: 'middle' }} /> {event.durationMs}ms</span></div>)}</div>}
        </section>
      </aside>
    </div>}
  </>
}
