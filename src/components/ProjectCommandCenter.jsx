import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Clock3, FileClock, Gauge, History, RefreshCw, ShieldCheck, Sparkles, Trash2, XCircle } from 'lucide-react'
import { getEngineeringEvents, clearEngineeringEvents, installEngineeringTelemetry, summarizeEngineeringEvents } from '../services/engineeringTelemetry'
import { runQualityGate, formatQualityGateResult } from '../services/qualityGate'
import { listProductionHistory, saveProduction, clearProductionHistory } from '../services/productionHistory'
import { listAuditLog, clearAuditLog, recordAudit } from '../services/auditLog'
import { formatAiCost, summarizeAiCosts } from '../services/aiCostCatalog'
import { runSystemDiagnostics } from '../services/systemDiagnostics'

const panelStyle = {
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  background: 'rgba(15,23,42,.52)',
  display: 'flex',
  justifyContent: 'flex-end',
  padding: 'max(0px, env(safe-area-inset-top)) max(0px, env(safe-area-inset-right)) max(0px, env(safe-area-inset-bottom)) max(0px, env(safe-area-inset-left))',
}

const cardStyle = {
  width: 'min(820px, 100vw)',
  height: '100%',
  background: '#fff',
  overflowY: 'auto',
  boxShadow: '-20px 0 60px rgba(0,0,0,.18)',
  padding: 'max(24px, env(safe-area-inset-top) + 18px) max(24px, env(safe-area-inset-right) + 18px) max(28px, env(safe-area-inset-bottom) + 20px) max(24px, env(safe-area-inset-left) + 18px)',
  fontFamily: 'inherit',
  color: '#0f172a',
}

const sectionStyle = { border: '1px solid #e2e8f0', borderRadius: 16, padding: 18, marginBottom: 16 }
const buttonStyle = { border: 0, background: '#f1f5f9', borderRadius: 9, padding: '8px 11px', cursor: 'pointer' }

function Status({ ok, label }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 9px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: ok ? '#dcfce7' : '#fee2e2', color: ok ? '#166534' : '#991b1b' }}>{ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{label}</span>
}

export default function ProjectCommandCenter({ children }) {
  const engineeringEnabled = import.meta.env.DEV || import.meta.env.VITE_ENGINEERING_CENTER === 'true'
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState('overview')
  const [events, setEvents] = useState([])
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(false)
  const [gateText, setGateText] = useState('')
  const [productions, setProductions] = useState([])
  const [audits, setAudits] = useState([])

  useEffect(() => { if (engineeringEnabled) installEngineeringTelemetry() }, [engineeringEnabled])

  const refreshLocal = useCallback(() => {
    setEvents(getEngineeringEvents())
    setProductions(listProductionHistory())
    setAudits(listAuditLog())
  }, [])

  const closeCenter = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = event => {
      if (event.key === 'Escape') closeCenter()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [closeCenter, open])

  const runDiagnostics = useCallback(async () => {
    setLoading(true)
    try {
      setHealth(await runSystemDiagnostics())
      recordAudit('system.diagnostics')
    } finally {
      setLoading(false)
      refreshLocal()
    }
  }, [refreshLocal])

  useEffect(() => {
    if (!engineeringEnabled || !open) return undefined
    const timer = window.setTimeout(() => { refreshLocal(); void runDiagnostics() }, 0)
    return () => window.clearTimeout(timer)
  }, [engineeringEnabled, open, refreshLocal, runDiagnostics])

  const metrics = useMemo(() => summarizeEngineeringEvents(events), [events])
  const costs = useMemo(() => summarizeAiCosts(events), [events])
  const gate = useMemo(() => runQualityGate(gateText, { minLength: 1, maxLength: 50000 }), [gateText])

  function wipeTelemetry() { clearEngineeringEvents(); recordAudit('telemetry.clear'); refreshLocal() }
  function wipeAudit() { clearAuditLog(); refreshLocal() }
  function wipeProductions() { clearProductionHistory(); recordAudit('production_history.clear'); refreshLocal() }
  function snapshotProduction() { saveProduction({ name: 'Snapshot do projeto', status: 'diagnóstico', summary: `${metrics.totalRequests} requests, ${metrics.successRate}% de sucesso` }); recordAudit('production.snapshot'); refreshLocal() }

  if (!engineeringEnabled) return children

  return <>
    {children}
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Abrir Centro de Engenharia"
      className="engineering-center-launcher"
      style={{ position: 'fixed', right: 'max(18px, env(safe-area-inset-right) + 12px)', bottom: 'max(18px, env(safe-area-inset-bottom) + 12px)', zIndex: 45, border: 0, borderRadius: 999, padding: '11px 15px', display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer', background: '#0f172a', color: '#fff', fontWeight: 800, boxShadow: '0 10px 30px rgba(15,23,42,.25)' }}
    >
      <Gauge size={17} /> <span>Centro</span>
    </button>

    {open && <div style={panelStyle} role="dialog" aria-modal="true" aria-label="Centro de Engenharia" onMouseDown={event => { if (event.target === event.currentTarget) closeCenter() }}>
      <aside style={cardStyle}>
        <header style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', marginBottom: 18 }}>
          <div><span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.4, opacity: .6 }}>ACHADOS EM 1 MIN</span><h2 style={{ margin: '5px 0', fontSize: 26 }}>Centro de Engenharia</h2><p style={{ margin: 0, opacity: .65 }}>Saúde, histórico, qualidade, custos e auditoria.</p></div>
          <button type="button" onClick={closeCenter} style={{ ...buttonStyle, minWidth: 40, minHeight: 40, fontSize: 20, lineHeight: 1 }} aria-label="Fechar Centro de Engenharia">×</button>
        </header>

        <nav style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }} aria-label="Seções do Centro de Engenharia">
          {[['overview','Visão geral'],['diagnostics','Diagnóstico'],['quality','Quality Gate'],['history','Histórico'],['costs','Custos'],['audit','Auditoria']].map(([id,label]) => <button key={id} type="button" onClick={() => setTab(id)} style={{ ...buttonStyle, background: tab === id ? '#0f172a' : '#f1f5f9', color: tab === id ? '#fff' : '#0f172a', fontWeight: 700 }}>{label}</button>)}
        </nav>

        {tab === 'overview' && <><section style={{ display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 10, marginBottom: 16 }}>{[['Requests', metrics.totalRequests],['Sucesso', `${metrics.successRate}%`],['Erros', metrics.failed],['Latência', `${metrics.avgLatency}ms`]].map(([label,value]) => <div key={label} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 14, padding: 14 }}><small style={{ opacity: .6 }}>{label}</small><strong style={{ display: 'block', fontSize: 22, marginTop: 5 }}>{value}</strong></div>)}</section><section style={sectionStyle}><h3 style={{ marginTop: 0 }}>Resumo operacional</h3><p style={{ opacity: .7 }}>O projeto mantém observabilidade local sem registrar payloads, API Keys ou credenciais.</p><div style={{ display: 'grid', gap: 9 }}><div><ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: 7 }} /> <Status ok label="Segurança ativa" /></div><div><Sparkles size={15} style={{ verticalAlign: 'middle', marginRight: 7 }} /> <Status ok={Boolean(health?.ok ?? true)} label={health ? (health.ok ? 'Diagnóstico OK' : 'Revisão necessária') : 'Diagnóstico não executado'} /></div></div></section></>}

        {tab === 'diagnostics' && <section style={sectionStyle}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><div><h3 style={{ margin: 0 }}>Diagnóstico completo</h3><small style={{ opacity: .6 }}>API, providers, autenticação, telemetria e storage.</small></div><button type="button" onClick={runDiagnostics} disabled={loading} style={buttonStyle}><RefreshCw size={14} /> {loading ? 'Testando' : 'Executar'}</button></div><div style={{ display: 'grid', gap: 10, marginTop: 16 }}>{(health?.checks || []).map(check => <div key={check.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: '9px 0', borderBottom: '1px solid #f1f5f9' }}><span>{check.label}<small style={{ display: 'block', opacity: .55 }}>{check.detail}</small></span><Status ok={check.ok} label={check.ok ? 'OK' : 'Falha'} /></div>)}</div>{!health && <p style={{ opacity: .6 }}>Execute o diagnóstico para verificar o ambiente.</p>}</section>}

        {tab === 'quality' && <section style={sectionStyle}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><div><h3 style={{ margin: 0 }}>Quality Gate</h3><small style={{ opacity: .6 }}>Validação genérica antes de liberar uma saída.</small></div><strong>{gate.score}%</strong></div><textarea value={gateText} onChange={event => setGateText(event.target.value)} placeholder="Cole aqui uma resposta ou resultado para validar..." rows={6} style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', border: '1px solid #cbd5e1', borderRadius: 10, padding: 11, font: 'inherit' }} /><div style={{ marginTop: 12 }}><Status ok={gate.status !== 'rejected'} label={formatQualityGateResult(gate)} />{gate.checks.map(check => <div key={check.id} style={{ display: 'flex', gap: 7, marginTop: 8, fontSize: 13 }}>{check.passed ? '✓' : '✕'} {check.label}: {check.detail}</div>)}</div></section>}

        {tab === 'history' && <><section style={sectionStyle}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><div><h3 style={{ margin: 0 }}><History size={17} style={{ verticalAlign: 'middle', marginRight: 7 }} />Chamadas de API</h3><small style={{ opacity: .6 }}>Últimas 100 chamadas, sem payloads ou credenciais.</small></div><div style={{ display: 'flex', gap: 6 }}><button type="button" onClick={() => setEvents(getEngineeringEvents())} style={buttonStyle} aria-label="Atualizar histórico"><RefreshCw size={14} /></button><button type="button" onClick={wipeTelemetry} style={{ ...buttonStyle, background: '#fee2e2', color: '#991b1b' }} aria-label="Limpar telemetria"><Trash2 size={14} /></button></div></div>{events.length === 0 ? <p style={{ opacity: .6 }}>Nenhuma chamada registrada ainda.</p> : <div style={{ display: 'grid', gap: 7, marginTop: 10 }}>{events.slice(0, 30).map(event => <div key={event.id} style={{ display: 'grid', gridTemplateColumns: '54px 1fr auto', gap: 9, alignItems: 'center', borderBottom: '1px solid #f1f5f9', padding: '8px 0', fontSize: 12 }}><strong>{event.status >= 400 || event.error ? 'ERRO' : 'OK'}</strong><span><b>{event.method}</b> {event.path}</span><span style={{ opacity: .55 }}><Clock3 size={12} style={{ verticalAlign: 'middle' }} /> {event.durationMs}ms</span></div>)}</div>}</section><section style={sectionStyle}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}><div><h3 style={{ margin: 0 }}><FileClock size={17} style={{ verticalAlign: 'middle', marginRight: 7 }} />Produções versionadas</h3><small style={{ opacity: .6 }}>Snapshots locais das etapas importantes.</small></div><div><button type="button" onClick={snapshotProduction} style={buttonStyle}>Salvar snapshot</button> <button type="button" onClick={wipeProductions} style={{ ...buttonStyle, color: '#991b1b' }} aria-label="Limpar produções"><Trash2 size={14} /></button></div></div>{productions.slice(0, 20).map(item => <div key={item.id} style={{ padding: '9px 0', borderBottom: '1px solid #f1f5f9' }}><b>{item.name || item.id}</b><small style={{ display: 'block', opacity: .55 }}>v{item.version} • {item.status || 'sem status'} • {new Date(item.updatedAt).toLocaleString('pt-BR')}</small></div>)}{productions.length === 0 && <p style={{ opacity: .6 }}>Nenhuma produção versionada.</p>}</section></>}

        {tab === 'costs' && <section style={sectionStyle}><h3 style={{ marginTop: 0 }}>Centro de custos de IA</h3><p style={{ opacity: .65 }}>Estimativas dependem das tarifas configuradas nas variáveis VITE_*; zero significa tarifa não configurada.</p><div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}><div style={{ background: '#f8fafc', padding: 14, borderRadius: 12 }}><small>Requests</small><strong style={{ display: 'block', fontSize: 22 }}>{costs.requests}</strong></div><div style={{ background: '#f8fafc', padding: 14, borderRadius: 12 }}><small>Custo estimado</small><strong style={{ display: 'block', fontSize: 22 }}>{formatAiCost(costs.total)}</strong></div><div style={{ background: '#f8fafc', padding: 14, borderRadius: 12 }}><small>Providers</small><strong style={{ display: 'block', fontSize: 22 }}>{Object.keys(costs.byProvider).length}</strong></div></div><div style={{ marginTop: 14 }}>{Object.entries(costs.byProvider).map(([provider,cost]) => <div key={provider} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid #f1f5f9' }}><span>{provider}</span><b>{formatAiCost(cost)}</b></div>)}</div></section>}

        {tab === 'audit' && <section style={sectionStyle}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><div><h3 style={{ margin: 0 }}>Auditoria</h3><small style={{ opacity: .6 }}>Ações importantes registradas sem dados sensíveis.</small></div><button type="button" onClick={wipeAudit} style={{ ...buttonStyle, color: '#991b1b' }} aria-label="Limpar auditoria"><Trash2 size={14} /></button></div>{audits.length === 0 ? <p style={{ opacity: .6 }}>Nenhum evento de auditoria.</p> : <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>{audits.slice(0, 40).map(item => <div key={item.id} style={{ padding: 9, background: '#f8fafc', borderRadius: 10 }}><b>{item.action}</b><small style={{ display: 'block', opacity: .55 }}>{new Date(item.createdAt).toLocaleString('pt-BR')}</small></div>)}</div>}</section>}
      </aside>
    </div>}
  </>
}
