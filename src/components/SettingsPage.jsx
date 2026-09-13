import { Check, Image, Settings, Sparkles, Video } from 'lucide-react'
import { useEffect, useState } from 'react'

const FALLBACK_CREDIT_CATALOG = [
  { id: 'product', label: 'Pesquisa de produto', description: 'Análise e inteligência para encontrar o melhor caminho.', credits: 2, icon: Sparkles },
  { id: 'creative', label: 'Estratégia', description: 'Planejamento criativo completo para a campanha.', credits: 3, icon: Sparkles },
  { id: 'model', label: 'Modelo', description: 'Seleção do modelo mais adequado para a criação.', credits: 2, icon: Sparkles },
  { id: 'quality', label: 'Quality Gate', description: 'Verificação de qualidade antes de liberar a próxima etapa.', credits: 4, icon: Check },
  { id: 'copy', label: 'Copy', description: 'Legenda, hook, CTA e hashtags.', credits: 2, icon: Sparkles },
  { id: 'video-script', label: 'Roteiro de vídeo', description: 'Estrutura e direção das cenas do vídeo.', credits: 3, icon: Video },
  { id: 'performance', label: 'Resultados', description: 'Análise de desempenho e aprendizados.', credits: 2, icon: Sparkles },
  { id: 'copilot', label: 'Assistente', description: 'Ajuda contextual para decisões durante a criação.', credits: 1, icon: Sparkles },
  { id: 'knowledge', label: 'Pesquisa', description: 'Pesquisa de conhecimento para apoiar a criação.', credits: 2, icon: Sparkles },
  { id: 'image', label: 'Imagem', description: 'Geração de uma imagem em qualidade média.', credits: 4, icon: Image },
  { id: 'video-silent', label: 'Vídeo sem voz', description: 'Vídeo de 8s, sem narração.', credits: 80, icon: Video },
  { id: 'video-voice', label: 'Vídeo com voz', description: 'Vídeo de 8s com narração.', credits: 82, icon: Video },
]

const ICONS = { image: Image, 'video-silent': Video, 'video-voice': Video, ai: Sparkles, product: Sparkles, creative: Sparkles, model: Sparkles, quality: Check, copy: Sparkles, 'video-script': Video, performance: Sparkles, copilot: Sparkles, knowledge: Sparkles }

export default function SettingsPage({ workspace, products, creationModes = [], objectiveOptions = [], formats = [], creationMode, contentObjective, selectedFormat, onChangeCreationMode, onChangeObjective, onChangeFormat }) {
  const [activeTab, setActiveTab] = useState('geral')
  const [credits, setCredits] = useState(null)
  const [creditsError, setCreditsError] = useState(false)
  const [creditCatalog, setCreditCatalog] = useState(FALLBACK_CREDIT_CATALOG)

  useEffect(() => {
    let cancelled = false
    const refreshCredits = async () => {
      try {
        const response = await fetch('/api/credits')
        const payload = await response.json()
        if (!response.ok || !payload?.ok) throw new Error(payload?.error?.message || 'Não foi possível consultar os créditos.')
        if (cancelled) return
        setCredits(Number(payload.credits) || 0)
        setCreditsError(false)
        if (Array.isArray(payload.catalog) && payload.catalog.length) {
          setCreditCatalog(payload.catalog.map(item => ({ ...item, icon: ICONS[item.id] || Sparkles })))
        }
      } catch {
        if (!cancelled) setCreditsError(true)
      }
    }
    refreshCredits()
    const refreshCreditsOnChange = () => refreshCredits()
    window.addEventListener('achados:wallet-updated', refreshCreditsOnChange)
    window.addEventListener('storage', refreshCreditsOnChange)
    return () => {
      cancelled = true
      window.removeEventListener('achados:wallet-updated', refreshCreditsOnChange)
      window.removeEventListener('storage', refreshCreditsOnChange)
    }
  }, [])

  return <div className="page">
    <header className="page-header"><div><span className="eyebrow">CONFIGURAÇÕES</span><h1>Configurações</h1><p>Escolha suas preferências. A IA cuida do restante.</p></div></header>
    <section className="settings-shell">
      <div className="settings-tabs" role="tablist" aria-label="Seções de configurações">
        {[['geral', 'Geral'], ['preferencias', 'Preferências']].map(([id, label]) => <button key={id} className={activeTab === id ? 'settings-tab active' : 'settings-tab'} onClick={() => setActiveTab(id)} role="tab" aria-selected={activeTab === id} type="button">{label}</button>)}
      </div>
      {activeTab === 'geral' && <div className="settings-grid">
        <section className="panel settings-card credit-summary-card">
          <div className="panel-heading"><div><span className="eyebrow">CRÉDITOS</span><h2>{creditsError ? 'Saldo indisponível' : credits === null ? 'Consultando saldo…' : `${credits.toLocaleString('pt-BR')} créditos disponíveis`}</h2><p>{creditsError ? 'Não foi possível consultar o saldo agora.' : 'Seu saldo é usado automaticamente nas gerações.'}</p></div><Sparkles size={18} /></div>
          <div className="credit-cost-list">{creditCatalog.map(item => { const Icon = item.icon || Sparkles; return <div className="credit-cost-row" key={item.id}><div className="credit-cost-icon"><Icon size={17} /></div><div><strong>{item.label}</strong><span>{item.description}</span></div><b>{item.credits} créditos</b></div> })}</div>
          <div className="selection-note"><strong>Como os créditos funcionam</strong><span>O consumo acontece quando a etapa é executada com sucesso. Se uma geração falhar antes de entregar o resultado, ela não deve contar como conteúdo concluído.</span></div>
        </section>
        <section className="panel settings-card"><div className="panel-heading"><div><span className="eyebrow">PROJETO</span><h2>{workspace.name}</h2></div><Check size={18} /></div><div className="setting-row"><div><strong>Status</strong><span>Seu projeto está pronto para criar.</span></div><span className="mock-badge">ATIVO</span></div><div className="setting-row"><div><strong>Seu catálogo</strong><span>{products.length} produto(s) salvo(s).</span></div><Image size={18} /></div></section>
        <section className="panel settings-card"><div className="panel-heading"><div><span className="eyebrow">COMO FUNCIONA</span><h2>Você só precisa aprovar</h2></div><Sparkles size={18} /></div><div className="settings-list"><div className="setting-row compact"><div><strong>1. Escolha o produto</strong><span>Selecione ou cadastre o produto que quer divulgar.</span></div></div><div className="setting-row compact"><div><strong>2. A IA prepara</strong><span>Estratégia, cenas, imagens, texto e roteiro.</span></div></div><div className="setting-row compact"><div><strong>3. Você aprova</strong><span>Você decide antes de cada etapa importante.</span></div></div><div className="setting-row compact"><div><strong>4. Publique e acompanhe</strong><span>Salve o conteúdo e veja os resultados.</span></div></div></div></section>
      </div>}
      {activeTab === 'preferencias' && <div className="settings-grid">
        <section className="panel settings-card"><div className="panel-heading"><div><span className="eyebrow">SEU JEITO DE TRABALHAR</span><h2>Preferências de criação</h2><p>Defina apenas o que você quer controlar.</p></div><Settings size={18} /></div><div className="settings-list"><label className="setting-control"><span><strong>Autonomia da IA</strong><small>Quanto menos você escolher, mais a IA decide.</small></span><select value={creationMode || ''} onChange={event => onChangeCreationMode?.(event.target.value)}>{creationModes.map(mode => <option key={mode.id} value={mode.id}>{mode.label}</option>)}</select></label><label className="setting-control"><span><strong>Objetivo</strong><small>O resultado que você quer priorizar.</small></span><select value={contentObjective || ''} onChange={event => onChangeObjective?.(event.target.value)}>{objectiveOptions.map(option => <option key={option} value={option}>{option}</option>)}</select></label><label className="setting-control"><span><strong>Formato</strong><small>Recomendado deixa a IA escolher.</small></span><select value={selectedFormat || ''} onChange={event => onChangeFormat?.(event.target.value)}><option value="">Automático recomendado</option>{formats.map(format => <option key={format.id} value={format.id}>{format.name}</option>)}</select></label></div></section>
        <section className="panel settings-card"><div className="panel-heading"><div><span className="eyebrow">PADRÃO DO APP</span><h2>IA trabalha. Você aprova.</h2></div><Sparkles size={18} /></div><div className="selection-note"><strong>Menos decisões</strong><span>A IA recomenda a direção mais adequada para cada produto.</span></div><div className="selection-note"><strong>Mais controle</strong><span>Você aprova o que deve avançar.</span></div></section>
      </div>}
    </section>
  </div>
}
