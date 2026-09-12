import { useMemo, useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock3, Copy, FileImage, History, Library, Plus, RotateCcw, Save, Sparkles, WandSparkles } from 'lucide-react'
import { contentTemplates } from '../data/contentTemplates'
import { buildStructuredPrompt, promptBuilderOptions } from '../data/promptBuilder'
import { explainQualityGate } from '../data/qualityGateReasons'
import { getProductionVersions, saveProductionVersion } from '../data/productionHistory'
import { useStudioMemory } from '../hooks/useStudioMemory'

const referenceKey = 'production-reference-library-v1'
const progressLabels = ['Produto', 'Estratégia', 'Imagens', 'Storyboard', 'Vídeo']

function readReferences() {
  if (typeof window === 'undefined') return []
  try {
    const value = JSON.parse(window.localStorage.getItem(referenceKey) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function writeReferences(items) {
  if (typeof window !== 'undefined') window.localStorage.setItem(referenceKey, JSON.stringify(items.slice(0, 60)))
}

function Progress({ currentStep = 1 }) {
  const step = Math.min(5, Math.max(1, Number(currentStep) || 1))
  const percent = Math.round(((step - 1) / 4) * 100)
  return <section className="panel">
    <div className="panel-heading"><div><span className="eyebrow">PROGRESSO REAL DO PROJETO</span><h2>{percent}% concluído</h2></div><Clock3 /></div>
    <div style={{ background: 'var(--surface-2, #eee)', borderRadius: 999, height: 10, overflow: 'hidden' }}><div style={{ width: `${Math.max(8, percent)}%`, height: '100%', background: 'currentColor', transition: 'width .25s ease' }} /></div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginTop: 14 }}>{progressLabels.map((label, index) => { const done = index + 1 < step; const active = index + 1 === step; return <div key={label} style={{ opacity: done || active ? 1 : .45, fontSize: 12 }}><strong>{done ? '✓ ' : active ? '● ' : '○ '}{label}</strong></div> })}</div>
  </section>
}

export default function ProductionWorkbench() {
  const { draftSnapshot } = useStudioMemory()
  const [tab, setTab] = useState('visao')
  const [references, setReferences] = useState(readReferences)
  const [reference, setReference] = useState({ name: '', url: '' })
  const [builder, setBuilder] = useState({ product: draftSnapshot?.productName || '', environment: 'academia', subject: 'produto em uso', lighting: 'natural', framing: 'corpo inteiro', style: 'comercial', action: 'demonstração', extra: '' })
  const [selectedTemplate, setSelectedTemplate] = useState(contentTemplates[0]?.id || '')
  const [copied, setCopied] = useState(false)
  const [savedVersion, setSavedVersion] = useState(null)

  const versions = useMemo(() => getProductionVersions(draftSnapshot?.productId || 'workspace'), [draftSnapshot, savedVersion])
  const quality = useMemo(() => explainQualityGate({
    strategy: draftSnapshot?.strategyApproved ? { approved: true } : null,
    storyboard: draftSnapshot?.storyboardApproved ? { approved: true } : null,
    approvedReference: draftSnapshot?.approvedCreatives?.length ? draftSnapshot.generatedImages?.[0] : null,
    prompt: draftSnapshot?.copyDraft?.caption || '',
    concepts: draftSnapshot?.generatedImages || [],
  }), [draftSnapshot])
  const prompt = useMemo(() => buildStructuredPrompt(builder), [builder])

  const addReference = () => {
    if (!reference.name.trim() || !reference.url.trim()) return
    const next = [{ id: `${Date.now()}`, ...reference, createdAt: new Date().toISOString() }, ...references]
    setReferences(next)
    writeReferences(next)
    setReference({ name: '', url: '' })
  }

  const saveVersion = () => {
    const productionId = draftSnapshot?.productId || 'workspace'
    const record = saveProductionVersion({
      productionId,
      productName: draftSnapshot?.productName || builder.product || 'Produção',
      type: 'workflow',
      input: { ...builder, template: selectedTemplate },
      result: { prompt, qualityScore: quality.score, currentStep: draftSnapshot?.currentStep || 1 },
      status: draftSnapshot ? 'Rascunho recuperável' : 'Planejamento',
    })
    setSavedVersion(record)
  }

  const copyPrompt = async () => {
    try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { setCopied(false) }
  }

  return <div className="page">
    <header className="page-header">
      <div><span className="eyebrow">WORKFLOW DE PRODUÇÃO</span><h1>Central de criação</h1><p>Templates, Prompt Builder, referências, Quality Gate, versões e recuperação em um único lugar.</p></div>
      <button className="secondary" type="button" onClick={() => { window.location.href = '/' }}><ArrowLeft size={16} /> Voltar ao app</button>
    </header>

    <div className="section-head" style={{ overflowX: 'auto' }}><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {[['visao', 'Visão geral'], ['templates', 'Templates'], ['prompt', 'Prompt Builder'], ['referencias', 'Biblioteca de referências'], ['qualidade', 'Quality Gate'], ['historico', 'Histórico e versões']].map(([id, label]) => <button key={id} className={tab === id ? 'primary' : 'secondary'} type="button" onClick={() => setTab(id)}>{label}</button>)}
    </div></div>

    {tab === 'visao' && <>
      <Progress currentStep={draftSnapshot?.currentStep || 1} />
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">RECUPERAÇÃO</span><h2>{draftSnapshot ? 'Rascunho encontrado' : 'Nenhum rascunho ativo'}</h2></div><RotateCcw /></div>{draftSnapshot ? <div><p><strong>{draftSnapshot.productName}</strong> • {draftSnapshot.stepLabel || 'produção em andamento'}</p><p>O estado foi preservado localmente. Volte ao app e use “Continuar criação” para recuperar o fluxo.</p><button className="primary" type="button" onClick={() => { window.location.href = '/' }}><RotateCcw size={16} /> Recuperar criação</button></div> : <p>Quando uma criação estiver em andamento, o snapshot aparecerá aqui para recuperação.</p>}</section>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">IDEMPOTÊNCIA</span><h2>Proteção contra geração duplicada</h2></div><CheckCircle2 /></div><p>A camada server-side de idempotência está preparada para receber uma chave única por solicitação e reaproveitar a resposta dentro da janela de segurança.</p><span className="form-success">Fundação pronta para imagem e vídeo</span></section>
    </>}

    {tab === 'templates' && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">TEMPLATES DE CONTEÚDO</span><h2>Comece com uma estrutura pronta</h2></div><Sparkles /></div><div className="product-grid">{contentTemplates.map(template => <button key={template.id} type="button" className={selectedTemplate === template.id ? 'strategy-card active' : 'strategy-card'} onClick={() => setSelectedTemplate(template.id)}><strong>{template.name}</strong><span>{template.objective} • {template.format}</span><small>{template.description}</small></button>)}</div></section>}

    {tab === 'prompt' && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">PROMPT BUILDER</span><h2>Monte o briefing visual por blocos</h2></div><WandSparkles /></div><div className="manual-product-grid">{Object.entries(promptBuilderOptions).map(([key, options]) => <label key={key}>{key}<select value={builder[key]} onChange={event => setBuilder(current => ({ ...current, [key]: event.target.value }))}>{options.map(option => <option key={option}>{option}</option>)}</select></label>)}<label>Produto<input value={builder.product} onChange={event => setBuilder(current => ({ ...current, product: event.target.value }))} placeholder="Nome do produto" /></label><label>Ação<input value={builder.action} onChange={event => setBuilder(current => ({ ...current, action: event.target.value }))} placeholder="O que acontece na cena" /></label><label>Detalhes extras<input value={builder.extra} onChange={event => setBuilder(current => ({ ...current, extra: event.target.value }))} placeholder="Regras ou detalhes importantes" /></label></div><div className="panel" style={{ marginTop: 16 }}><p style={{ whiteSpace: 'pre-wrap' }}>{prompt}</p><button className="secondary" type="button" onClick={copyPrompt}><Copy size={16} /> {copied ? 'Copiado' : 'Copiar prompt'}</button></div></section>}

    {tab === 'referencias' && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">BIBLIOTECA DE REFERÊNCIAS</span><h2>Organize referências visuais reutilizáveis</h2></div><Library /></div><div className="radar-url-row"><input value={reference.name} onChange={event => setReference(current => ({ ...current, name: event.target.value }))} placeholder="Nome da referência" /><input value={reference.url} onChange={event => setReference(current => ({ ...current, url: event.target.value }))} placeholder="URL HTTPS da referência" /><button className="primary" type="button" onClick={addReference}><Plus size={16} /> Adicionar</button></div>{references.length ? <div className="product-grid" style={{ marginTop: 18 }}>{references.map(item => <article className="product-card" key={item.id}><div className="product-card-body"><FileImage size={22} /><h3>{item.name}</h3><a href={item.url} target="_blank" rel="noreferrer">Abrir referência</a></div></article>)}</div> : <p>Nenhuma referência salva ainda.</p>}</section>}

    {tab === 'qualidade' && <section className="panel"><div className="panel-heading"><div><span className="eyebrow">QUALITY GATE EXPLICÁVEL</span><h2>{quality.score}/100 • {quality.approved ? 'Aprovado' : 'Precisa de revisão'}</h2></div><CheckCircle2 /></div><div className="score-list">{quality.checks.map(check => <div className="score-row" key={check.id}><span>{check.label}</span><strong>{check.pass ? 'OK' : 'Revisar'}</strong></div>)}</div>{quality.failures.length ? <div className="form-error" style={{ marginTop: 14 }}>{quality.failures.map(failure => <p key={failure}>{failure}</p>)}</div> : <span className="form-success">Nenhuma falha encontrada.</span>}</section>}

    {tab === 'historico' && <>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">VERSIONAMENTO</span><h2>Salvar uma nova versão</h2></div><Save /></div><p>Versões são locais e não dependem de créditos da API.</p><button className="primary" type="button" onClick={saveVersion}><Save size={16} /> Salvar versão atual</button>{savedVersion && <span className="form-success" style={{ display: 'block', marginTop: 10 }}>Versão {savedVersion.version} salva.</span>}</section>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">HISTÓRICO</span><h2>{versions.length} versões registradas</h2></div><History /></div>{versions.length ? versions.map(item => <div key={item.id} className="director-scene"><span>V{item.version}</span><strong>{item.productName}</strong><small>{item.status} • {new Date(item.createdAt).toLocaleString('pt-BR')}</small></div>) : <p>O histórico aparecerá depois da primeira versão salva.</p>}</section>
    </>}
  </div>
}
