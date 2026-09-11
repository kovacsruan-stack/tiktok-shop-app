import { useEffect, useMemo, useState } from 'react'
import { BarChart3, CheckCircle2, Coins, Image, Search, Settings2, Sparkles, Video, X } from 'lucide-react'
import { COST_RULES, actionLabel, clearUsage, estimateAction, getBudgets, getUsageSummary, setBudgets } from '../services/usageTracker'
import CreditCenter from './CreditCenter'

const money = value => `$${Number(value || 0).toFixed(3)}`

export default function CostCenter() {
  const [summary, setSummary] = useState(getUsageSummary())
  const [showSettings, setShowSettings] = useState(false)
  const [budgets, setBudgetState] = useState(getBudgets())

  function refresh() { setSummary(getUsageSummary()); setBudgetState(getBudgets()) }
  useEffect(() => {
    const handler = () => refresh()
    window.addEventListener('achados:usage-updated', handler)
    return () => window.removeEventListener('achados:usage-updated', handler)
  }, [])

  const actions = useMemo(() => [
    ['discovery', 'Pesquisa', estimateAction('discovery'), Search],
    ['creative', 'Ideia', estimateAction('creative'), Sparkles],
    ['image', 'Imagem', estimateAction('image', { quality: 'medium', size: '1024x1536' }), Image],
    ['video', 'Vídeo', estimateAction('video', { seconds: 8 }), Video],
    ['copilot', 'Copiloto', estimateAction('copilot'), Coins],
  ], [])

  function saveSettings(event) {
    event.preventDefault()
    setBudgets({ openai: Number(budgets.openai || 0), google: Number(budgets.google || 0) })
    setShowSettings(false)
    refresh()
  }

  return <div className="page cost-center-page">
    <header className="page-header">
      <div><span className="eyebrow">IA E CUSTOS</span><h1>Controle de gastos</h1><p>Veja quanto cada ação pode custar e defina um limite mensal. O sistema prioriza opções econômicas antes de usar modelos mais caros.</p></div>
      <button className="secondary" type="button" onClick={() => setShowSettings(value => !value)}><Settings2 size={15} /> Limites</button>
    </header>

    <CreditCenter />

    <section className="cost-summary-grid">
      <article className="cost-card cost-card-main"><span>Estimado este mês</span><strong>{money(summary.total)}</strong><small>O valor é uma estimativa baseada nas ações registradas.</small></article>
      <article className="cost-card"><span>Saldo OpenAI</span><strong>{money(summary.remaining.openai)}</strong><small>Orçamento configurado: {money(summary.budgets.openai)}</small></article>
      <article className="cost-card"><span>Saldo Google</span><strong>{money(summary.remaining.google)}</strong><small>Orçamento configurado: {money(summary.budgets.google)}</small></article>
    </section>

    <section className="cost-section"><div className="section-heading"><div><span className="eyebrow">ANTES DE GERAR</span><h2>Quanto custa cada ação</h2></div></div>
      <div className="cost-action-grid">{actions.map(([id, label, cost, Icon]) => <article className="cost-action" key={id}><div className="cost-action-icon"><Icon size={18} /></div><div><strong>{label}</strong><span>A partir de aproximadamente</span><b>{money(cost)}</b></div></article>)}</div>
    </section>

    <section className="cost-section"><div className="section-heading"><div><span className="eyebrow">ECONOMIA AUTOMÁTICA</span><h2>Como o sistema economiza</h2></div></div>
      <div className="economy-list"><div><CheckCircle2 size={17} /><span>Pesquisa e planejamento usam o modelo econômico por padrão.</span></div><div><CheckCircle2 size={17} /><span>A IA tenta decidir antes de gastar créditos de imagem ou vídeo.</span></div><div><CheckCircle2 size={17} /><span>Imagens são geradas em quantidade limitada para evitar desperdício.</span></div><div><CheckCircle2 size={17} /><span>Vídeo só é liberado depois de existir uma imagem/ideia aprovada.</span></div></div>
    </section>

    <section className="cost-section"><div className="section-heading"><div><span className="eyebrow">HISTÓRICO</span><h2>Onde o dinheiro está indo</h2></div><button className="text-button" type="button" onClick={() => { if (window.confirm('Limpar o histórico estimado deste navegador?')) { clearUsage(); refresh() } }}>Limpar histórico</button></div>
      {summary.events.length === 0 ? <div className="results-empty">Ainda não há ações registradas.</div> : <div className="usage-table">{summary.events.slice(0, 30).map(event => <div className="usage-row" key={event.id}><div><strong>{actionLabel(event.action)}</strong><span>{new Date(event.createdAt).toLocaleString('pt-BR')}</span></div><span>{event.provider === 'google' ? 'Google' : 'OpenAI'}</span><b>{money(event.costUsd)}</b></div>)}</div>}
    </section>

    {showSettings && <div className="cost-settings"><form onSubmit={saveSettings}><div><strong>Limites mensais</strong><button className="icon-button" type="button" onClick={() => setShowSettings(false)} aria-label="Fechar"><X size={16} /></button></div><label>OpenAI (US$)<input type="number" min="0" step="1" value={budgets.openai} onChange={event => setBudgetState(value => ({ ...value, openai: event.target.value }))} /></label><label>Google (US$)<input type="number" min="0" step="1" value={budgets.google} onChange={event => setBudgetState(value => ({ ...value, google: event.target.value }))} /></label><button className="primary" type="submit">Salvar limites</button></form></div>}

    <p className="cost-footnote">Os valores de texto e pesquisa são calculados pela utilização estimada de tokens/chamadas. Imagem e vídeo usam referências públicas de preço e podem variar por modelo, qualidade, duração e resolução. O painel não consulta o saldo financeiro real da conta do provider.</p>
  </div>
}
