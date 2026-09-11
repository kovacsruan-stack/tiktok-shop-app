import { useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  Bot,
  Check,
  ChevronRight,
  CircleDollarSign,
  Heart,
  Home,
  Image,
  Menu,
  Package,
  Plus,
  Play,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  Video,
  WandSparkles,
} from 'lucide-react'
import { formats, modelBases } from './data/mockData'
import { buildCreativePlan, recommendFormat } from './data/creativeDirector'
import { analyzeProduct } from './data/productAnalysis'
import { createVisualConceptSet } from './data/visualConcepts'
import VisualConceptsPanel from './components/VisualConceptsPanel'
import SettingsPage from './components/SettingsPage'
import { useWorkspaceState } from './hooks/useWorkspaceState'
import VideoGenerationPanel from './components/VideoGenerationPanel'
import {
  buildVideoGenerationInput,
  buildStoryboardSummary,
  selectApprovedVideoReference,
  videoUiStatuses,
} from './data/videoGeneration'
import { editVideo, generateVideo } from './services/videoProvider'
import { createManualProduct } from './services/productSources/manualProductSource'
import { importProductFromUrl } from './services/productSources/productSourceRegistry'
import { normalizeProduct, productSources } from './data/productDomain'
import { buildPublishingCopy } from './data/copyGenerator'
import { createContentRecord, createEmptyMetrics } from './data/contentLibrary'
import { createCampaign } from './data/campaignBuilder'
import { buildCreativeHypotheses } from './data/learningEngine'
import { learningEventTypes, recordLearningEvent } from './services/learningEngine'
import { recommendCreativeForProduct } from './data/creativeRecommender'
import { calculatePerformanceMetrics } from './data/performanceMetrics'
import { createDiscoveryCandidates } from './data/discoveryCandidate'
import { useStudioMemory } from './hooks/useStudioMemory'
import ContentsLibraryPage from './components/ContentsLibraryPage'
import ModelLibraryPage from './components/ModelLibraryPage'
import ProductManager from './components/ProductManager'
import {
  getProduct,
  getProductProviderContext,
  getProducts,
  productProviderStatuses,
} from './services/productProvider'

const navItems = [
  { id: 'dashboard', label: 'Início', icon: Home },
  { id: 'radar', label: 'Produtos', icon: Search },
  { id: 'modelos', label: 'Modelos', icon: UserRound },
  { id: 'conteudos', label: 'Meus conteúdos', icon: Package },
  { id: 'resultados', label: 'Resultados', icon: BarChart3 },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
]

const scoreItems = [['Viral', 'viral'], ['Vídeo IA', 'aiVideo'], ['Demo', 'demo'], ['Comercial', 'commercial'], ['Oportunidade', 'opportunity']]
const workflowSteps = [['01', 'Produto', Package], ['02', 'Estratégia', WandSparkles], ['03', 'Imagens', Image], ['04', 'Storyboard', Target], ['05', 'Vídeo', Play]]
const objectiveOptions = ['Vender', 'Explicar', 'Viralizar', 'Testar']
const creationModes = [
  { id: 'automatic', label: 'Criar com IA', description: 'A IA decide o restante e você só aprova.' },
  { id: 'assisted', label: 'Assistido', description: 'Você escolhe só o que importa e a IA recomenda.' },
  { id: 'manual', label: 'Personalizar', description: 'Mostra opções avançadas para ajustar a estratégia.' },
]
const importedProductsStorageKey = 'achados-em-1-min:imported-products'
const modelsStorageKey = 'achados-em-1-min:models'

function readStoredProducts() {
  if (typeof window === 'undefined') return []
  try {
    const stored = JSON.parse(window.localStorage.getItem(importedProductsStorageKey) || '[]')
    return Array.isArray(stored) ? stored.map(normalizeProduct).filter(product => product.source !== productSources.mock && product.sourceMetadata?.providerStatus !== 'mock' && product.sourceLabel !== 'MOCK') : []
  } catch {
    return []
  }
}

function normalizeModel(model = {}) {
  return {
    ...model,
    references: (model.references || []).map(reference => typeof reference === 'string'
      ? { id: reference, src: '', alt: reference }
      : reference),
    characteristics: model.characteristics || [],
    rules: model.rules || [],
    status: model.status || 'active',
  }
}

function readStoredModels() {
  if (typeof window === 'undefined') return modelBases.map(normalizeModel)
  try {
    const stored = JSON.parse(window.localStorage.getItem(modelsStorageKey) || 'null')
    return (Array.isArray(stored) && stored.length ? stored : modelBases).map(normalizeModel)
  } catch {
    return modelBases.map(normalizeModel)
  }
}

function Score({ value, label }) {
  const numericValue = Number.isFinite(Number(value)) ? Number(value) : 0
  const displayValue = Number.isFinite(Number(value)) ? Number(value) : '—'
  return <div className="score-row"><span>{label}</span><div className="score-track"><i style={{ width: `${numericValue}%` }} /></div><strong>{displayValue}</strong></div>
}

function ProductCard({ product, isFavorite, onSelect, onToggleFavorite }) {
  const imageCandidates = [...new Set([
    product?.image,
    product?.images?.[0],
    product?.images?.[1],
    product?.images?.[2],
    product?.sourceMetadata?.imageUrl,
    product?.sourceMetadata?.image,
    product?.sourceMetadata?.thumbnailUrl,
    product?.sourceMetadata?.thumbnail,
  ].filter(Boolean))]
  const [imageIndex, setImageIndex] = useState(0)
  const image = imageCandidates[imageIndex] || ''

  return <article className="product-card">
    <button className="product-favorite-button" onClick={() => onToggleFavorite(product.id)} type="button" aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}>
      <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
    </button>
    <button className="product-card-main" onClick={() => onSelect(product)} type="button">
      <div className="product-thumb">{image ? <img src={image} alt={product.name} loading="lazy" onError={() => setImageIndex(current => current + 1)} /> : <Package size={30} />}</div>
      <div className="product-card-body">
        <div className="card-top"><span className="pill">{product.category}</span><span className="trend">{product.trend}</span></div>
        <h3>{product.name}</h3><p>{product.reason}</p>
        <div className="score-list">{scoreItems.slice(0, 3).map(([itemLabel, key]) => <Score key={key} label={itemLabel} value={product[key]} />)}</div>
        <div className="card-footer"><span className="status">{product.status}</span><span className="pill">{product.sourceLabel}</span><ChevronRight size={18} /></div>
      </div>
    </button>
  </article>
}

function OpportunityCard({ product, onAnalyze }) {
  const score = product.opportunityScore
  const dimensions = score?.dimensions || {}
  const scoreValue = key => dimensions[key]?.value ?? 0

  return <article className="opportunity-card">
    <div className="opportunity-thumb">{typeof product.image === 'string' ? <img src={product.image} alt={product.name} /> : <Package size={30} />}<span>{product.sourceLabel || 'MOCK'}</span></div>
    <div className="opportunity-body">
      <div className="card-top"><span className="pill">{product.category}</span><span className="trend">{product.trend || 'Tendência não disponível'}</span></div>
      <h3>{product.name}</h3>
      <div className="opportunity-price">{product.price !== null && product.price !== undefined ? `${product.currency === 'BRL' ? 'R$' : product.currency} ${Number(product.price).toFixed(2).replace('.', ',')}` : 'Preço não identificado'}{product.originalPrice !== null && product.originalPrice !== undefined && product.originalPrice > product.price && <small> de {product.currency === 'BRL' ? 'R$' : product.currency} {Number(product.originalPrice).toFixed(2).replace('.', ',')}</small>}</div>
      <div className="opportunity-score"><strong>{score?.score ?? product.opportunity}</strong><span>Opportunity Score</span><b>{score?.recommendation || 'Observe'}</b></div>
      <div className="opportunity-scores"><Score label="Trend" value={scoreValue('trend')} /><Score label="Visual" value={scoreValue('visual')} /><Score label="AI Video" value={scoreValue('aiVideoFeasibility')} /><Score label="Commercial" value={scoreValue('commercialPotential')} /><Score label="Saturation" value={scoreValue('saturation')} /></div>
      <p>{product.reason || score?.explanation}</p>
      <div className="opportunity-actions"><button className="primary" onClick={onAnalyze} type="button">Analisar com IA</button>{product.url && <a className="text-button" href={product.sourceMetadata?.affiliateUrl || product.url} target="_blank" rel="noreferrer">Ver produto</a>}</div>
    </div>
  </article>
}

function Dashboard({
  productsList,
  savedContents,
  draftSnapshot,
  onOpenRadar,
  onOpenContents,
  onContinueDraft,
  onSelectProduct,
  favoriteProductIds,
  onToggleFavorite,
}) {
  const topProducts = [...productsList].filter(product => product?.source !== productSources.mock && product?.sourceMetadata?.providerStatus !== 'mock' && product?.sourceLabel !== 'MOCK').sort((a, b) => b.opportunity - a.opportunity).slice(0, 3)
  const waitingApproval = savedContents.filter(content => content.status === 'Em produção').length
  const readyContents = savedContents.filter(content => content.status === 'Pronto').length

  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">ACHADOS EM 1 MIN</span>
        <h1>O que você quer fazer hoje?</h1>
        <p>{draftSnapshot ? 'Você tem uma criação em andamento.' : 'Comece escolhendo um produto.'}</p>
      </div>

    </header>





    <div className="home-brand-line"><strong>Achados em 1 Min</strong><span>IA para conteúdo</span></div>

    <section className="home-action-grid">
      <button className="home-action-card" onClick={onOpenRadar} type="button">
        <Package />
        <strong>Produtos</strong>
        <span>Cadastre, importe, pesquise e escolha produtos para iniciar uma criação.</span>
      </button>
      <button className="home-action-card" onClick={draftSnapshot ? onContinueDraft : onOpenContents} type="button">
        <Play />
        <strong>Continuar criação</strong>
        <span>{draftSnapshot ? `${draftSnapshot.productName} • ${draftSnapshot.stepLabel}` : 'Em preparação até existir um projeto em andamento.'}</span>
      </button>
    </section>

    <section className="section-head">
      <div>
        <h2>Seu trabalho</h2>
        <p>Visão rápida do que está pronto e do que ainda precisa da sua aprovação.</p>
      </div>
      <button className="text-button" onClick={onOpenContents} type="button">Abrir biblioteca <ChevronRight size={16} /></button>
    </section>

    <section className="stats-grid">
      <div className="stat"><Video /><span>Vídeos prontos</span><strong>{readyContents}</strong><small>conteúdos salvos</small></div>
      <div className="stat"><Check /><span>Aguardando aprovação</span><strong>{waitingApproval}</strong><small>itens em produção</small></div>
      <div className="stat"><Sparkles /><span>Criação em andamento</span><strong>{draftSnapshot ? 1 : 0}</strong><small>{draftSnapshot ? draftSnapshot.productName : 'sem rascunho atual'}</small></div>
      <div className="stat"><BarChart3 /><span>Resultados</span><strong>{savedContents.reduce((sum, item) => sum + (item.results?.views || 0), 0)}</strong><small>desempenho registrado</small></div>
    </section>

    {topProducts.length > 0 && (
      <>
        <section className="section-head">
          <div>
            <h2>Produtos em destaque</h2>
            <p>Os produtos mais promissores do provider atual já ficam prontos para virar conteúdo.</p>
          </div>
        </section>
        <div className="product-grid">
          {topProducts.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favoriteProductIds.includes(product.id)}
              onToggleFavorite={onToggleFavorite}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      </>
    )}
  </div>
}

// eslint-disable-next-line no-unused-vars
function Radar({
  productsList,
  providerContext,
  providerStatus,
  productsError,
  onSelectProduct,
  onAddProduct,
  onRefreshProducts,
}) {
  const [filter, setFilter] = useState('Todos')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('opportunity')
  const [minScore, setMinScore] = useState(0)
  const [trendFilter, setTrendFilter] = useState('Todos')
  const [videoFilter, setVideoFilter] = useState('Todos')
  const [saturationFilter, setSaturationFilter] = useState('Todos')
  const [sourceFilter, setSourceFilter] = useState('Todos')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [manualError, setManualError] = useState('')
  const [manualInput, setManualInput] = useState({ name: '', category: 'Casa', description: '', price: '', image: '', url: '', features: '' })
  const [productUrl, setProductUrl] = useState('')
  const [importStatus, setImportStatus] = useState('idle')
  const [importMessage, setImportMessage] = useState('')
  const [importedSeed, setImportedSeed] = useState(null)

  const candidates = useMemo(() => createDiscoveryCandidates(productsList), [productsList])
  const filtered = useMemo(() => candidates
    .map(candidate => candidate.product)
    .filter(product => {
      const dimensions = product.opportunityScore?.dimensions || {}
      const matchesCategory = filter === 'Todos' || product.category === filter
      const normalizedQuery = query.trim().toLowerCase()
      const matchesQuery = !normalizedQuery || `${product.name} ${product.category} ${product.reason}`.toLowerCase().includes(normalizedQuery)
      const matchesMinScore = (product.opportunityScore?.score || 0) >= minScore
      const matchesTrend = trendFilter === 'Todos' || (dimensions.trend?.value || 0) >= Number(trendFilter)
      const matchesVideo = videoFilter === 'Todos' || (dimensions.aiVideoFeasibility?.value || 0) >= Number(videoFilter)
      const saturation = dimensions.saturation?.value || 0
      const matchesSaturation = saturationFilter === 'Todos' || saturation >= Number(saturationFilter)
      const matchesSource = sourceFilter === 'Todos' || product.sourceLabel === sourceFilter
      return matchesCategory && matchesQuery && matchesMinScore && matchesTrend && matchesVideo && matchesSaturation && matchesSource
    })
    .sort((first, second) => {
      const values = {
        opportunity: product => product.opportunityScore?.score || 0,
        trend: product => productDimensions(product).trend?.value || 0,
        video: product => productDimensions(product).aiVideoFeasibility?.value || 0,
        commercial: product => productDimensions(product).commercialPotential?.value || 0,
        saturation: product => productDimensions(product).saturation?.value || 0,
        recent: product => product.sourceMetadata?.discoveredAt || '',
      }
      const getValue = values[sort] || values.opportunity
      return sort === 'recent' ? String(getValue(second)).localeCompare(String(getValue(first))) : getValue(second) - getValue(first)
    }), [candidates, filter, minScore, query, saturationFilter, sort, sourceFilter, trendFilter, videoFilter])

  const refreshOpportunities = async () => {
    setIsRefreshing(true)
    try {
      await onRefreshProducts?.()
    } finally {
      setIsRefreshing(false)
    }
  }

  function productDimensions(product) {
    return product.opportunityScore?.dimensions || {}
  }

  const importProduct = async () => {
    setImportStatus('loading')
    setImportMessage('Importando produto...')
    setManualOpen(false)
    setManualError('')
    setImportedSeed(null)
    const result = await importProductFromUrl(productUrl)
    if (!result.ok) {
      setImportStatus('error')
      setImportMessage(result.error.message)
      return
    }

    if (result.requiresManual) {
      const product = normalizeProduct(result.product)
      setImportedSeed(product)
      setManualInput(current => ({
        ...current,
        name: product.name,
        category: product.category === 'Não identificada' ? 'Casa' : product.category,
        description: product.description,
        price: product.price ?? '',
        image: product.image || '',
        url: product.url,
      }))
      setManualOpen(true)
      setImportStatus('partial')
      setImportMessage(result.warnings?.join(' ') || 'Produto identificado, mas alguns dados não estão disponíveis.')
      return
    }

    onAddProduct(result.product)
    setProductUrl('')
    setImportStatus('success')
    setImportMessage('Produto importado e adicionado ao Radar.')
  }

  return <div className="page">
    <header className="page-header"><div><span className="eyebrow">ENCONTRAR PRODUTOS</span><h1>🔥 Oportunidades encontradas pela IA</h1><p>A IA analisou tendências e encontrou produtos com potencial para virar conteúdo.</p></div><div className="radar-actions"><label className="search"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar produto..." aria-label="Buscar produto" /></label><button className="secondary" onClick={() => setManualOpen(current => !current)} type="button"><Plus size={16} /> Adicionar manual</button><button className="primary" onClick={refreshOpportunities} disabled={isRefreshing} type="button"><RefreshCw size={16} /> {isRefreshing ? 'Atualizando...' : 'Atualizar oportunidades'}</button></div></header>
    <section className="radar-toolbar"><label>Categoria<select value={filter} onChange={event => setFilter(event.target.value)}><option>Todos</option><option>Casa</option><option>Tecnologia</option><option>Lifestyle</option></select></label><label>Ordenar<select value={sort} onChange={event => setSort(event.target.value)}><option value="opportunity">Melhor oportunidade</option><option value="trend">Tendência</option><option value="video">Potencial de vídeo</option><option value="commercial">Potencial comercial</option><option value="saturation">Menor saturação</option><option value="recent">Mais recentes</option></select></label><label>Score mínimo<select value={minScore} onChange={event => setMinScore(Number(event.target.value))}><option value="0">Todos</option><option value="60">60+</option><option value="75">75+</option><option value="85">85+</option></select></label><label>Tendência<select value={trendFilter} onChange={event => setTrendFilter(event.target.value)}><option value="Todos">Todos</option><option value="70">70+</option><option value="85">85+</option></select></label><label>Vídeo IA<select value={videoFilter} onChange={event => setVideoFilter(event.target.value)}><option value="Todos">Todos</option><option value="75">75+</option><option value="90">90+</option></select></label><label>Saturação<select value={saturationFilter} onChange={event => setSaturationFilter(event.target.value)}><option value="Todos">Todos</option><option value="50">50+</option><option value="70">70+</option></select></label><label>Fonte<select value={sourceFilter} onChange={event => setSourceFilter(event.target.value)}><option value="Todos">Todos</option><option value="MOCK">MOCK</option><option value="MANUAL">MANUAL</option><option value="TIKTOK SHOP">TIKTOK SHOP</option></select></label></section>
    <div className="radar-note"><Bot size={18} /><div><strong>{providerContext.label} {providerStatus === productProviderStatuses.notConnected ? 'indisponível' : 'ativo'}.</strong><span>{providerStatus === productProviderStatuses.notConnected ? 'Fonte externa indisponível. O Radar continua com oportunidades mock.' : 'Descoberta baseada em dados simulados, com justificativa e score explicáveis.'}</span>{productsError && <span>{productsError}</span>}</div></div>
    {filtered.length ? <div className="opportunity-grid">{filtered.map(product => <OpportunityCard key={product.id} product={product} onAnalyze={() => onSelectProduct(product)} />)}</div> : <div className="empty-state"><Search size={28} /><strong>Nenhuma oportunidade encontrada</strong><span>Ajuste os filtros ou atualize as oportunidades.</span></div>}
    <section className="panel radar-input-panel"><div className="panel-heading"><div><span className="eyebrow">IMPORTAÇÃO DE PRODUTO</span><h2>Cole o link da TikTok Shop</h2><p>A página é lida apenas com dados públicos. Se houver bloqueio, complete os campos manualmente.</p></div><Search /></div><div className="radar-url-row"><input value={productUrl} onChange={event => setProductUrl(event.target.value)} placeholder="https://shop.tiktok.com/br/pdp/..." aria-label="URL do produto TikTok Shop" /><button className="secondary" onClick={importProduct} disabled={importStatus === 'loading'} type="button">{importStatus === 'loading' ? 'Importando...' : 'Importar produto'}</button></div>{importMessage && <span role={importStatus === 'error' ? 'alert' : 'status'} aria-live="polite" className={importStatus === 'error' ? 'form-error' : 'form-success'}>{importMessage}</span>}</section>
    {manualOpen && <section className="panel radar-input-panel"><div className="panel-heading"><div><span className="eyebrow">IMPORTAÇÃO AUTOMÁTICA LIMITADA</span><h2>Complete os dados do produto</h2><p>O link original será preservado. Preencha o que não foi identificado.</p></div><Package /></div><div className="manual-product-grid">{[['name', 'Nome'], ['description', 'Descrição'], ['price', 'Preço'], ['image', 'Imagem'], ['url', 'URL'], ['features', 'Características']].map(([key, label]) => <label key={key}>{label}<input value={manualInput[key]} onChange={event => setManualInput(current => ({ ...current, [key]: event.target.value }))} placeholder={label} /></label>)}<label>Categoria<select value={manualInput.category} onChange={event => setManualInput(current => ({ ...current, category: event.target.value }))}>{['Casa', 'Tecnologia', 'Lifestyle'].map(item => <option key={item}>{item}</option>)}</select></label></div>{manualError && <span className="form-error">{manualError}</span>}<button className="primary" onClick={() => { const result = createManualProduct({ ...importedSeed, ...manualInput, image: manualInput.image || null, source: importedSeed?.source || productSources.manual, sourceMetadata: importedSeed?.sourceMetadata, price: manualInput.price ? Number(manualInput.price) : null }); if (!result.ok) { setManualError(result.error.message); return } onAddProduct(result.product); setManualOpen(false); setManualError(''); setImportedSeed(null); setImportStatus('success'); setImportMessage('Produto salvo no Radar.'); setManualInput({ name: '', category: 'Casa', description: '', price: '', image: '', url: '', features: '' }) }} type="button"><Plus size={16} /> Salvar produto no Radar</button></section>}
  </div>
}

function Workflow({ currentStep }) {
  return <div className="workflow">{workflowSteps.map(([number, title, Icon], index) => {
    const step = index + 1
    const isDone = step < currentStep
    const isCurrent = step === currentStep
    return <div className={`workflow-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`} key={number}><span>{number}</span><Icon /><strong>{title}</strong><small>{isDone ? 'Concluído' : isCurrent ? 'Em revisão' : 'Pendente'}</small></div>
  })}</div>
}

function CreativeDirector({ plan, strategyApproved, onApproveStrategy, onSelectStrategy, onOpenRadar }) {
  const isBlocked = plan.qualityGate.state === 'BLOCKED'
  const approvalLabel = strategyApproved
    ? 'Estratégia aprovada'
    : plan.qualityGate.state === 'READY'
      ? 'Aprovar estratégia'
      : plan.qualityGate.state === 'REVIEW'
        ? 'Aprovar após revisão'
        : 'Estratégia bloqueada'
  const approvalMessage = strategyApproved
    ? 'Conceitos visuais estão liberados para geração.'
    : isBlocked
      ? 'Revise os dados do produto antes de continuar.'
      : plan.qualityGate.state === 'REVIEW'
        ? 'Confira os pontos de revisão antes de liberar os conceitos.'
        : 'A IA já decidiu o plano. Você só precisa aprovar para seguir.'

  return <section className="panel director-panel">
    <div className="panel-heading"><div><span className="eyebrow">RECOMENDAÇÃO DA IA • V0.9</span><h2>Estratégia recomendada</h2></div><Sparkles /></div>
    <div className="director-grid"><div><span className="director-label">OBJETIVO</span><strong>{plan.objective}</strong></div><div><span className="director-label">FORMATO</span><strong>{plan.formatLabel}</strong></div><div><span className="director-label">ÁUDIO</span><strong>{plan.videoStrategy.audioLabel}</strong></div><div><span className="director-label">CENAS</span><strong>{plan.sceneCount}</strong></div><div><span className="director-label">ORÇAMENTO</span><strong>{plan.budgetLabel}</strong></div><div><span className="director-label">DURAÇÃO</span><strong>{plan.duration}</strong></div><div><span className="director-label">AÇÃO</span><strong>{plan.action}</strong></div><div><span className="director-label">CTA</span><strong>{plan.cta}</strong></div></div>
    <div className="director-hook"><span className="director-label">HOOK</span><p>{plan.hook}</p></div>
    <div className="director-scenes">{plan.sceneStructure.map((scene, index) => <div className="director-scene" key={`${scene}-${index}`}><span>0{index + 1}</span><strong>{scene}</strong><small>{plan.videoStrategy.structure[index] || 'Desenvolvimento visual orientado ao produto.'}</small></div>)}</div>
    <div className="director-meta"><span><strong>Ambiente:</strong> {plan.environment}</span><span><strong>Estilo:</strong> {plan.visualApproach.style}</span><span><strong>Justificativa:</strong> {plan.rationale}</span></div>
    <div className="director-recommendation"><Bot size={18} /><div><strong>Por que recomendamos isso?</strong><span>{plan.analysis.angleRecommendation}. {plan.rationale}</span></div><b>{plan.confidence}%</b></div>
    <div className="strategy-grid">{plan.strategies.map(strategy => <button key={strategy.id} className={plan.selectedStrategy?.id === strategy.id ? 'strategy-card active' : 'strategy-card'} onClick={() => onSelectStrategy?.(strategy.id)} type="button"><strong>{strategy.name}</strong><span>{strategy.hook}</span><small>Creative Score {strategy.creativeScore} • dificuldade {strategy.estimatedDifficulty}</small></button>)}</div>
    <div className={`quality-gate quality-gate-${plan.qualityGate.state.toLowerCase()}`}><div><span className="director-label">CREATIVE QUALITY GATE</span><strong>{plan.qualityGate.score}/100 • {plan.qualityGate.state}</strong></div><span>{plan.qualityGate.reason}</span><b>Campaign Score {plan.campaignScore.score}</b></div>
    <div className="director-approval-row"><button className={strategyApproved ? 'secondary' : 'primary'} onClick={onApproveStrategy} disabled={isBlocked || strategyApproved} type="button"><Check size={16} /> {approvalLabel}</button>{isBlocked && <button className="secondary" onClick={onOpenRadar} type="button">Completar dados</button>}<span>{approvalMessage}</span></div>
  </section>
}

function ProductRequiredState({ title, description, onOpenRadar }) {
  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">PRODUTO OBRIGATÓRIO</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </header>
    <section className="panel empty-state">
      <Package size={28} />
      <strong>Escolha um produto antes de continuar</strong>
      <span>Assim o mesmo `product.id` segue intacto em campanha, criativos, storyboard e vídeo.</span>
      <button className="primary" onClick={onOpenRadar} type="button">Encontrar produto</button>
    </section>
  </div>
}

function Campaigns({
  selectedProduct,
  selectedModel,
  models,
  selectedModelId,
  onSelectModel,
  selectedFormat,
  aiPlanStatus,
  aiPlanError,
  creationMode,
  setCreationMode,
  contentObjective,
  setContentObjective,
  plan,
  concepts,
  analysis,
  currentStep,
  approvedCreatives,
  generatedImages,
  strategyApproved,
  onSelectFormat,
  onApproveStrategy,
  onSelectStrategy,
  storyboardScenes,
  storyboardApproved,
  onApproveStoryboard,
  videoState,
  videoError,
  videoVersions,
  selectedVideo,
  selectedVideoVersionId,
  onSelectVideoVersion,
  videoApproved,
  onGenerateVideo,
  onEditVideo,
  onRejectVideo,
  onUseVideo,
  copyDraft,
  onImproveCopy,
  onSaveContent,
  onOpenRadar,
}) {
  const product = selectedProduct

  if (!product || !plan || !analysis) {
    return <section className="panel creation-start"><div><span className="eyebrow">CRIAR CONTEÚDO</span><h2>Comece escolhendo um produto</h2><p>O produto é escolhido na área Produtos. Depois disso, você volta para cá e continua o fluxo de estratégia, imagens, storyboard e vídeo.</p></div><button className="primary" onClick={onOpenRadar} type="button"><Search size={16} /> Abrir Produtos <ChevronRight size={16} /></button></section>
  }

  const storyboardUnlocked = strategyApproved && approvedCreatives.length > 0

  return <div className="page">
    <header className="page-header creation-page-header"><div><span className="eyebrow">CRIAR CONTEÚDO</span><h1>{product.name}</h1><p>A IA pensa, recomenda e produz. Você aprova o que importa.</p></div><span className="mock-badge">PRODUTO • {product.sourceLabel}</span></header>
    <Workflow currentStep={currentStep} />

    <section className="panel creation-control-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">COMO CRIAR</span>
          <h2>Menos decisões, mais produção</h2>
          <p>Escolha só o objetivo e deixe a IA organizar o resto.</p>
        </div>
        <WandSparkles />
      </div>

      <div className="mode-row">
        {creationModes.map(mode => <button key={mode.id} className={creationMode === mode.id ? 'filter active' : 'filter'} onClick={() => setCreationMode(mode.id)} type="button">{mode.label}</button>)}
      </div>

      <label className="campaign-model-select">Modelo visual<select value={selectedModelId} onChange={event => onSelectModel(event.target.value)}>{models.filter(model => model.status === 'active').map(model => <option value={model.id} key={model.id}>{model.name}</option>)}</select><small>As referências selecionadas serão usadas nos prompts quando o provider suportar imagens de referência.</small></label>

      <div className="mode-description">
        {creationModes.find(mode => mode.id === creationMode)?.description}
        {creationMode === 'automatic' && <span className="ai-plan-status">{aiPlanStatus === 'loading' ? 'Consultando OpenAI...' : aiPlanStatus === 'ready' ? '✓ Estratégia decidida pela OpenAI' : aiPlanStatus === 'error' ? `⚠ ${aiPlanError}` : 'Aguardando análise da OpenAI'}</span>}
      </div>

      <div className="objective-row">
        {objectiveOptions.map(item => <button key={item} className={contentObjective === item ? 'filter active' : 'filter'} onClick={() => setContentObjective(item)} type="button">{item}</button>)}
      </div>

      <div className="campaign-layout campaign-analysis-only">
        <div className="panel nested-panel">
          <span className="eyebrow">ANÁLISE DO PRODUTO</span>
          <h3>{product.name}</h3>
          <p>{analysis.summary}</p>
          <div className="analysis-grid">
            <div><strong>Problema</strong><span>{analysis.problem}</span></div>
            <div><strong>Benefício principal</strong><span>{analysis.benefits[0]}</span></div>
            <div><strong>Ambiente natural</strong><span>{analysis.naturalEnvironment}</span></div>
            <div><strong>Público</strong><span>{analysis.audience}</span></div>
          </div>
        </div>


      </div>

      {creationMode === 'manual' && (
        <div className="advanced-panel">
          <span className="eyebrow">OPÇÕES AVANÇADAS</span>
          <div className="format-grid">{formats.map(item => <button key={item.id} className={`format-card ${selectedFormat === item.id ? 'selected' : ''}`} onClick={() => onSelectFormat(item.id)} aria-pressed={selectedFormat === item.id} type="button"><span>{item.name}</span><small>{item.description}</small>{selectedFormat === item.id && <Check size={15} />}</button>)}</div>
        </div>
      )}
    </section>

    <CreativeDirector plan={plan} strategyApproved={strategyApproved} onApproveStrategy={onApproveStrategy} onSelectStrategy={onSelectStrategy} onOpenRadar={onOpenRadar} />

    {storyboardUnlocked && currentStep >= 4 && <>
      <section className="panel storyboard-panel" id="storyboard-panel">
        <div className="panel-heading"><div><span className="eyebrow">STORYBOARD</span><h2>Revisão da sequência</h2></div><Target /></div>
        <div className="storyboard-grid">{storyboardScenes.map(scene => <div className="storyboard-card" key={scene.id}><span>{scene.id.split('-').pop()}</span><strong>{scene.title}</strong><small>{scene.detail}</small></div>)}</div>
        <button className={storyboardApproved ? 'secondary' : 'primary'} onClick={onApproveStoryboard} type="button"><Play size={16} /> {storyboardApproved ? 'Storyboard aprovado' : 'Aprovar storyboard'}</button>
        {storyboardApproved && <div className="generation-result"><Check size={17} /><div><strong>Storyboard aprovado</strong><span>A etapa de vídeo já pode usar a imagem aprovada como referência.</span></div></div>}
      </section>

      <VideoGenerationPanel
        product={product}
        model={selectedModel}
        plan={plan}
        concepts={concepts}
        generatedImages={generatedImages}
        approvedCreatives={approvedCreatives}
        strategyApproved={strategyApproved}
        storyboardApproved={storyboardApproved}
        videoState={videoState}
        videoError={videoError}
        generatedVideo={selectedVideo}
        videoVersions={videoVersions}
        selectedVideoVersionId={selectedVideoVersionId}
        onSelectVideoVersion={onSelectVideoVersion}
        videoApproved={videoApproved}
        onGenerateVideo={onGenerateVideo}
        onEditVideo={onEditVideo}
        onRejectVideo={onRejectVideo}
        onUseVideo={onUseVideo}
        copyDraft={copyDraft}
        onImproveCopy={onImproveCopy}
        onSaveContent={onSaveContent}
      />
    </>}
  </div>
}

function Creatives({
  selectedProduct,
  selectedModel,
  plan,
  currentStep,
  setCurrentStep,
  approvedCreatives,
  setApprovedCreatives,
  generatedImages,
  setGeneratedImages,
  generationRecords,
  setGenerationRecords,
  setPage,
  strategyApproved,
  onReturnToStrategy,
  onConceptApprovalChange,
  onOpenRadar,
}) {
  const product = selectedProduct

  if (!product || !plan) {
    return <ProductRequiredState title="Nenhum produto selecionado" description="Os criativos só podem ser gerados para um produto realmente escolhido no Radar." onOpenRadar={onOpenRadar} />
  }

  if (!strategyApproved) {
    return <div className="page">
      <header className="page-header"><div><span className="eyebrow">CRIATIVOS</span><h1>Estratégia pendente</h1><p>Os conceitos visuais só são liberados depois da aprovação da estratégia.</p></div><span className="mock-badge">BLOQUEADO</span></header>
      <Workflow currentStep={2} />
      <section className="panel storyboard-panel"><div className="panel-heading"><div><span className="eyebrow">APROVAÇÃO OBRIGATÓRIA</span><h2>Volte para a estratégia</h2></div><Bot /></div><div className="selection-note"><strong>Fluxo protegido</strong><span>Revise formato, áudio, cenas, orçamento, duração, estrutura, confiança, justificativa, CTA e ação antes de liberar os conceitos visuais.</span></div><button className="primary" onClick={onReturnToStrategy} type="button"><ChevronRight size={16} /> Revisar estratégia</button></section>
    </div>
  }

  return <div className="page">
    <header className="page-header"><div><span className="eyebrow">CRIATIVOS</span><h1>Conceitos visuais</h1><p>{product.name} • {plan.formatLabel} • gere, revise e aprove antes do storyboard.</p></div><span className="mock-badge">IMAGENS • MOCK</span></header>
    <Workflow currentStep={Math.max(currentStep, 3)} />
    <div className="creative-banner"><Bot size={22} /><div><strong>Direção automática</strong><span>Os prompts são adaptados ao produto, formato e análise para gerar variações úteis no dia a dia.</span></div></div>
    <VisualConceptsPanel product={product} model={selectedModel} plan={plan} generatedImages={generatedImages} setGeneratedImages={setGeneratedImages} generationRecords={generationRecords} setGenerationRecords={setGenerationRecords} strategyApproved={strategyApproved} onResetStrategy={onReturnToStrategy} onConceptApprovalChange={onConceptApprovalChange} approvedCreatives={approvedCreatives} setApprovedCreatives={setApprovedCreatives} />
    <div className="review-bar"><div><strong>{approvedCreatives.length} de {conceptsLength(plan)} criativos aprovados</strong><span>Somente aprovados avançam para storyboard e vídeo.</span></div><button className="primary" disabled={!strategyApproved || !approvedCreatives.length} onClick={() => { setCurrentStep(4); setPage('campanhas') }} type="button">Ir para storyboard <ChevronRight size={16} /></button></div>
  </div>
}

function Results({ savedContents, onUpdateContent, onOpenContents }) {
  const [selectedContentId, setSelectedContentId] = useState(savedContents[0]?.id || '')
  const selectedContent = savedContents.find(item => item.id === selectedContentId)
  const [draftMetrics, setDraftMetrics] = useState(selectedContent?.results || createEmptyMetrics())
  const totals = savedContents.reduce((acc, item) => ({
    views: acc.views + (item.results?.views || 0),
    likes: acc.likes + (item.results?.likes || 0),
    comments: acc.comments + (item.results?.comments || 0),
    conversions: acc.conversions + (item.results?.conversions || 0),
  }), { views: 0, likes: 0, comments: 0, conversions: 0 })
  const hypotheses = buildCreativeHypotheses(savedContents)
  const recommendation = recommendCreativeForProduct(savedContents)
  const selectContent = contentId => {
    setSelectedContentId(contentId)
    const content = savedContents.find(item => item.id === contentId)
    setDraftMetrics(content?.results || createEmptyMetrics())
  }
  const saveMetrics = () => {
    if (!selectedContent || !onUpdateContent) return
    onUpdateContent(selectedContent.id, current => ({ ...current, results: calculatePerformanceMetrics(draftMetrics) }))
  }

  return <div className="page"><header className="page-header"><div><span className="eyebrow">RESULTADOS</span><h1>Resultado dos conteúdos</h1><p>Dados inseridos manualmente para comparar o que já foi salvo.</p></div></header><div className="stats-grid"><div className="stat"><TrendingUp /><span>Visualizações</span><strong>{totals.views}</strong><small>entrada manual</small></div><div className="stat"><Heart /><span>Curtidas</span><strong>{totals.likes}</strong><small>conteúdos salvos</small></div><div className="stat"><BarChart3 /><span>Comentários</span><strong>{totals.comments}</strong><small>entrada manual</small></div><div className="stat"><CircleDollarSign /><span>Conversões</span><strong>{totals.conversions}</strong><small>entrada manual</small></div></div>{!savedContents.length && <section className="panel results-empty"><div><span className="eyebrow">RESULTADOS MANUAIS</span><h2>Registre os resultados do conteúdo</h2><p>Primeiro salve um conteúdo em Meus conteúdos. Depois você poderá lançar visualizações, curtidas, comentários e conversões aqui.</p></div><button className="primary" onClick={onOpenContents} type="button">Abrir Meus conteúdos <ChevronRight size={16} /></button></section>}{selectedContent && <section className="panel results-editor"><div className="panel-heading"><div><span className="eyebrow">REGISTRAR RESULTADO</span><h2>{selectedContent.productName}</h2></div><BarChart3 /></div><select value={selectedContentId} onChange={event => selectContent(event.target.value)} aria-label="Conteúdo"><option value="">Selecione um conteúdo</option>{savedContents.map(item => <option key={item.id} value={item.id}>{item.productName}</option>)}</select><div className="metrics-editor">{['views', 'likes', 'comments', 'shares', 'saves', 'clicks', 'conversions'].map(key => <label key={key}>{key}<input type="number" min="0" value={draftMetrics[key] || 0} onChange={event => setDraftMetrics(current => ({ ...current, [key]: Number(event.target.value) }))} /></label>)}</div><button className="primary" onClick={saveMetrics} type="button">Salvar resultados</button></section>}<section className="panel learning"><div className="panel-heading"><div><span className="eyebrow">CREATIVE RECOMMENDER</span><h2>Próxima recomendação</h2></div><Sparkles /></div><div className="selection-note"><strong>{recommendation.format || 'Aguardando histórico'}</strong><span>{recommendation.reason}</span><small>{recommendation.disclaimer}</small></div>{hypotheses.length ? hypotheses.slice(0, 4).map((item, index) => <div className="learning-row" key={item.id}><span>0{index + 1}</span><strong>{item.statement}</strong><small>{item.disclaimer} • {item.performance}% engagement</small></div>) : <div className="learning-row"><span>01</span><strong>Ainda não há dados suficientes</strong><small>Registre resultados manuais para gerar hipóteses.</small></div>}</section></div>
}

function conceptsLength(plan) {
  return Math.min(plan.sceneStructure.length, 4)
}

function getStepLabel({ currentStep, storyboardApproved, videoVersions, selectedVideo }) {
  if (selectedVideo) return 'Vídeo'
  if (storyboardApproved || videoVersions.length) return 'Storyboard'
  if (currentStep >= 3) return 'Imagens'
  return 'Estratégia'
}

export default function AppV04() {
  // eslint-disable-next-line no-unused-vars
const productProviderContext = getProductProviderContext()
  const [page, setPage] = useState('dashboard')
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [productsList, setProductsList] = useState([])
  const [importedProducts, setImportedProducts] = useState(readStoredProducts)
  const [models, setModels] = useState(readStoredModels)
  const [selectedModelId, setSelectedModelId] = useState(() => readStoredModels()[0]?.id || '')
// eslint-disable-next-line no-unused-vars
  const [productsStatus, setProductsStatus] = useState(productProviderStatuses.loading)
// eslint-disable-next-line no-unused-vars
  const [productsError, setProductsError] = useState('')
  const [selectedFormat, setSelectedFormat] = useState('')
  const [selectedStrategyId, setSelectedStrategyId] = useState('')
  const [contentObjective, setContentObjective] = useState('Vender')
  const [creationMode, setCreationMode] = useState('assisted')
  const [aiPlan, setAiPlan] = useState(null)
  const [aiPlanStatus, setAiPlanStatus] = useState('idle')
  const [aiPlanError, setAiPlanError] = useState('')
  const [currentStep, setCurrentStep] = useState(1)
  const [strategyApproved, setStrategyApproved] = useState(false)
  const [storyboardApproved, setStoryboardApproved] = useState(false)
  const [approvedCreatives, setApprovedCreatives] = useState([])
  const [generatedImages, setGeneratedImages] = useState([])
  const [generationRecords, setGenerationRecords] = useState([])
  const [videoState, setVideoState] = useState(videoUiStatuses.idle)
  const [videoError, setVideoError] = useState('')
  const [videoVersions, setVideoVersions] = useState([])
  const [selectedVideoVersionId, setSelectedVideoVersionId] = useState('')
  const [videoApproved, setVideoApproved] = useState(false)
  const [copyDraft, setCopyDraft] = useState(null)
  const [copyVersion, setCopyVersion] = useState(1)
  const [menuOpen, setMenuOpen] = useState(false)
  const { workspace, providers, saveProvider, removeProvider } = useWorkspaceState()
  const {
    savedContents,
    favoriteProductIds,
    draftSnapshot,
    saveDraftSnapshot,
    saveContent,
    updateContent,
    toggleFavoriteProduct,
  } = useStudioMemory()

  const selectedModel = models.find(model => model.id === selectedModelId) || models[0] || null

  useEffect(() => {
    window.localStorage.setItem(modelsStorageKey, JSON.stringify(models))
  }, [models])

  const saveModel = model => {
    const normalizedModel = normalizeModel(model)
    setModels(current => [normalizedModel, ...current.filter(item => item.id !== normalizedModel.id)])
    setSelectedModelId(normalizedModel.id)
  }

  const toggleModel = modelId => {
    setModels(current => current.map(model => model.id === modelId ? { ...model, status: model.status === 'active' ? 'inactive' : 'active' } : model))
  }

  const deleteModel = modelId => {
    setModels(current => {
      if (current.length <= 1) return current
      const next = current.filter(model => model.id !== modelId)
      if (selectedModelId === modelId) setSelectedModelId(next[0]?.id || '')
      return next
    })
  }

  useEffect(() => {
    let active = true

    async function loadProductsCatalog() {
      setProductsStatus(productProviderStatuses.loading)
      setProductsError('')

      try {
        const response = await getProducts()

        if (!active) {
          return
        }

        const storedIds = new Set(importedProducts.map(product => product.id))
        setProductsList([...importedProducts, ...(response.products || []).map(normalizeProduct).filter(product => product.source !== productSources.mock && product.sourceMetadata?.providerStatus !== 'mock' && product.sourceLabel !== 'MOCK' && !storedIds.has(product.id))])
        setProductsStatus(response.status || productProviderStatuses.ready)
        setProductsError(response.error || '')
      } catch (error) {
        if (!active) {
          return
        }

        setProductsList([])
        setProductsStatus(productProviderStatuses.error)
        setProductsError(error.message || 'Não foi possível carregar os produtos.')
      }
    }

    loadProductsCatalog()

    return () => {
      active = false
    }
  }, [importedProducts])

  // eslint-disable-next-line no-unused-vars
const addCatalogProduct = product => {
    const normalizedProduct = normalizeProduct(product)
    setImportedProducts(current => {
      const next = [normalizedProduct, ...current.filter(item => item.id !== normalizedProduct.id)]
      window.localStorage.setItem(importedProductsStorageKey, JSON.stringify(next))
      return next
    })
    setProductsList(current => [normalizedProduct, ...current.filter(item => item.id !== normalizedProduct.id)])
  }

  const analysis = useMemo(
    () => (selectedProduct ? analyzeProduct(selectedProduct, contentObjective) : null),
    [contentObjective, selectedProduct],
  )
  const recommendedFormat = useMemo(
    () => (selectedProduct ? recommendFormat(selectedProduct, contentObjective) : ''),
    [contentObjective, selectedProduct],
  )
  const resolvedFormatId = creationMode === 'manual'
    ? selectedFormat || recommendedFormat
    : recommendedFormat
  useEffect(() => {
    let cancelled = false

    async function loadAiPlan() {
      if (creationMode !== 'automatic' || !selectedProduct || !analysis) {
        setAiPlan(null)
        setAiPlanStatus('idle')
        setAiPlanError('')
        return
      }

      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })
      setAiPlanStatus('loading')
      setAiPlanError('')

      try {
        const response = await fetch('/api/creative/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.')
        }
        if (!cancelled) {
          setAiPlan(payload.plan)
          setAiPlanStatus('ready')
        }
      } catch (error) {
        if (!cancelled) {
          setAiPlan(null)
          setAiPlanStatus('error')
          setAiPlanError(error.message || 'OpenAI indisponível.')
        }
      }
    }

    loadAiPlan()
    return () => { cancelled = true }
  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])

  useEffect(() => {
    let cancelled = false

    async function loadAiPlan() {
      if (creationMode !== 'automatic' || !selectedProduct || !analysis) {
        setAiPlan(null)
        setAiPlanStatus('idle')
        setAiPlanError('')
        return
      }

      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })
      setAiPlanStatus('loading')
      setAiPlanError('')

      try {
        const response = await fetch('/api/creative/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.')
        }
        if (!cancelled) {
          setAiPlan(payload.plan)
          setAiPlanStatus('ready')
        }
      } catch (error) {
        if (!cancelled) {
          setAiPlan(null)
          setAiPlanStatus('error')
          setAiPlanError(error.message || 'OpenAI indisponível.')
        }
      }
    }

    loadAiPlan()
    return () => { cancelled = true }
  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])

  useEffect(() => {
    let cancelled = false

    async function loadAiPlan() {
      if (creationMode !== 'automatic' || !selectedProduct || !analysis) {
        setAiPlan(null)
        setAiPlanStatus('idle')
        setAiPlanError('')
        return
      }

      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })
      setAiPlanStatus('loading')
      setAiPlanError('')

      try {
        const response = await fetch('/api/creative/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.')
        }
        if (!cancelled) {
          setAiPlan(payload.plan)
          setAiPlanStatus('ready')
        }
      } catch (error) {
        if (!cancelled) {
          setAiPlan(null)
          setAiPlanStatus('error')
          setAiPlanError(error.message || 'OpenAI indisponível.')
        }
      }
    }

    loadAiPlan()
    return () => { cancelled = true }
  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])

  useEffect(() => {
    let cancelled = false

    async function loadAiPlan() {
      if (creationMode !== 'automatic' || !selectedProduct || !analysis) {
        setAiPlan(null)
        setAiPlanStatus('idle')
        setAiPlanError('')
        return
      }

      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })
      setAiPlanStatus('loading')
      setAiPlanError('')

      try {
        const response = await fetch('/api/creative/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.')
        }
        if (!cancelled) {
          setAiPlan(payload.plan)
          setAiPlanStatus('ready')
        }
      } catch (error) {
        if (!cancelled) {
          setAiPlan(null)
          setAiPlanStatus('error')
          setAiPlanError(error.message || 'OpenAI indisponível.')
        }
      }
    }

    loadAiPlan()
    return () => { cancelled = true }
  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])

  useEffect(() => {
    let cancelled = false

    async function loadAiPlan() {
      if (creationMode !== 'automatic' || !selectedProduct || !analysis) {
        setAiPlan(null)
        setAiPlanStatus('idle')
        setAiPlanError('')
        return
      }

      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })
      setAiPlanStatus('loading')
      setAiPlanError('')

      try {
        const response = await fetch('/api/creative/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ product: selectedProduct, model: selectedModel, objective: contentObjective, localPlan }),
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error?.message || 'Não foi possível consultar o Diretor Criativo da OpenAI.')
        }
        if (!cancelled) {
          setAiPlan(payload.plan)
          setAiPlanStatus('ready')
        }
      } catch (error) {
        if (!cancelled) {
          setAiPlan(null)
          setAiPlanStatus('error')
          setAiPlanError(error.message || 'OpenAI indisponível.')
        }
      }
    }

    loadAiPlan()
    return () => { cancelled = true }
  }, [analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId])

  const activePlan = useMemo(
    () => {
      if (!selectedProduct || !analysis) {
        return null
      }

      const localPlan = buildCreativePlan(selectedProduct, resolvedFormatId || 'uso-real', selectedModel, { objective: contentObjective, analysis, strategyId: selectedStrategyId })
      if (creationMode !== 'automatic' || !aiPlan) return localPlan
      return { ...localPlan, ...aiPlan, formatId: aiPlan.formatId || localPlan.formatId, formatLabel: formats.find(item => item.id === (aiPlan.formatId || localPlan.formatId))?.name || localPlan.formatLabel, sceneCount: aiPlan.sceneCount || localPlan.sceneCount, audio: aiPlan.audio || localPlan.audio, budget: aiPlan.budget || localPlan.budget, objective: aiPlan.objective || localPlan.objective, analysis: aiPlan.analysis || localPlan.analysis, visualApproach: { ...localPlan.visualApproach, ...(aiPlan.visualApproach || {}) }, source: 'openai' }
    },
    [aiPlan, analysis, contentObjective, creationMode, resolvedFormatId, selectedModel, selectedProduct, selectedStrategyId],
  )
  const activeConcepts = useMemo(
    () => (selectedProduct && activePlan
      ? createVisualConceptSet(selectedProduct, selectedModel, activePlan.formatId)
      : []),
    [activePlan, selectedModel, selectedProduct],
  )
  const approvedVideoReference = useMemo(
    () => (activeConcepts.length
      ? selectApprovedVideoReference({
        concepts: activeConcepts,
        approvedIndexes: approvedCreatives,
        generatedImages,
      })
      : null),
    [activeConcepts, approvedCreatives, generatedImages],
  )
  const storyboardScenes = useMemo(
    () => (activePlan && selectedProduct
      ? buildStoryboardSummary(
        activePlan,
        selectedProduct,
        approvedVideoReference?.image?.id || '',
      )
      : []),
    [activePlan, approvedVideoReference, selectedProduct],
  )
  const selectedVideo = useMemo(
    () => videoVersions.find(item => item.id === selectedVideoVersionId) || videoVersions[videoVersions.length - 1] || null,
    [selectedVideoVersionId, videoVersions],
  )

  useEffect(() => {
    if (!selectedProduct || !activePlan) {
      return
    }

    saveDraftSnapshot({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      selectedFormat,
      selectedModelId,
      contentObjective,
      creationMode,
      currentStep,
      strategyApproved,
      storyboardApproved,
      approvedCreatives,
      generatedImages,
      generationRecords,
      videoVersions,
      selectedVideoVersionId,
      videoApproved,
      copyDraft,
      copyVersion,
      stepLabel: getStepLabel({
        currentStep,
        storyboardApproved,
        videoVersions,
        selectedVideo,
      }),
    })
  }, [activePlan, approvedCreatives, contentObjective, copyDraft, copyVersion, creationMode, currentStep, generatedImages, generationRecords, saveDraftSnapshot, selectedFormat, selectedModelId, selectedProduct, selectedVideo, selectedVideoVersionId, storyboardApproved, strategyApproved, videoApproved, videoVersions])

  const resetMediaProgress = () => {
    setApprovedCreatives([])
    setGeneratedImages([])
    setGenerationRecords([])
    setStoryboardApproved(false)
    setVideoVersions([])
    setSelectedVideoVersionId('')
    setVideoState(videoUiStatuses.idle)
    setVideoError('')
    setVideoApproved(false)
    setCopyDraft(null)
    setCopyVersion(1)
  }

  const resetVideoProgress = () => {
    setStoryboardApproved(false)
    setVideoVersions([])
    setSelectedVideoVersionId('')
    setVideoState(videoUiStatuses.idle)
    setVideoError('')
    setVideoApproved(false)
    setCopyDraft(null)
    setCopyVersion(1)
  }

  const goToStrategyStep = () => {
    setStrategyApproved(false)
    resetMediaProgress()
    setCurrentStep(2)
    setPage('campanhas')
    setMenuOpen(false)
  }

  const selectProduct = product => {
    if (!product) {
      return
    }

    setSelectedProduct(product)
    setSelectedFormat('')
    setSelectedStrategyId('')
    setContentObjective('Vender')
    setCreationMode('assisted')
    resetMediaProgress()
    setStrategyApproved(false)
    setCurrentStep(2)
    setPage('campanhas')
    setMenuOpen(false)
    recordLearningEvent(learningEventTypes.productSelected, { productId: product.id })
  }

  const applyDraftSnapshot = () => {
    if (!draftSnapshot) {
      setPage('radar')
      return
    }

    getProduct(draftSnapshot.productId).then(response => {
      if (!response.product) {
        setPage('radar')
        setMenuOpen(false)
        return
      }

      setSelectedProduct(response.product)
      setSelectedFormat(draftSnapshot.selectedFormat || '')
      setSelectedModelId(draftSnapshot.selectedModelId || models[0]?.id || '')
      setContentObjective(draftSnapshot.contentObjective || 'Vender')
      setCreationMode(draftSnapshot.creationMode || 'assisted')
      setCurrentStep(draftSnapshot.currentStep || 2)
      setStrategyApproved(Boolean(draftSnapshot.strategyApproved))
      setStoryboardApproved(Boolean(draftSnapshot.storyboardApproved))
      setApprovedCreatives(draftSnapshot.approvedCreatives || [])
      setGeneratedImages(draftSnapshot.generatedImages || [])
      setGenerationRecords(draftSnapshot.generationRecords || [])
      setVideoVersions(draftSnapshot.videoVersions || [])
      setSelectedVideoVersionId(draftSnapshot.selectedVideoVersionId || '')
      setVideoApproved(Boolean(draftSnapshot.videoApproved))
      setCopyDraft(draftSnapshot.copyDraft || null)
      setCopyVersion(draftSnapshot.copyVersion || 1)
      setVideoState(videoUiStatuses.idle)
      setVideoError('')
      setPage('campanhas')
      setMenuOpen(false)
    })
  }

  const handleSelectFormat = formatId => {
    setSelectedFormat(formatId)
    setCreationMode('manual')
    resetMediaProgress()
    setStrategyApproved(false)
    setCurrentStep(2)
  }

  const handleSelectStrategy = strategyId => {
    setSelectedStrategyId(strategyId)
    resetMediaProgress()
    setStrategyApproved(false)
    setCurrentStep(2)
    recordLearningEvent(learningEventTypes.strategySelected, { productId: selectedProduct?.id, strategyId })
  }

  const applyAiRecommendation = () => {
    if (!selectedProduct) {
      setPage('radar')
      return
    }

    setSelectedFormat(recommendedFormat)
    setCreationMode('automatic')
    resetVideoProgress()
    setCurrentStep(2)
  }

  const openManual = () => {
    if (!selectedProduct) {
      setPage('radar')
      return
    }

    setCreationMode('manual')
    setSelectedFormat(recommendedFormat)
  }

  const approveStrategy = () => {
    if (!activePlan) {
      setPage('radar')
      return
    }

    if (!activePlan.qualityGate.canContinue) {
      setVideoError(`Quality Gate bloqueado: ${activePlan.qualityGate.reason}`)
      return
    }

    setStrategyApproved(true)
    resetVideoProgress()
    setCurrentStep(3)
    setPage('criativos')
    setMenuOpen(false)
  }

  const approveStoryboard = () => {
    setStoryboardApproved(true)
    setCurrentStep(5)
  }

  const buildCopy = (video, variant = 1) => buildPublishingCopy({
    product: selectedProduct,
    objective: contentObjective,
    plan: activePlan,
    analysis,
    videoVersion: video,
    variant,
  })

  const handleGenerateVideo = async () => {
    if (!selectedProduct || !activePlan) {
      setVideoError('Escolha um produto antes de gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
      return
    }

    const approvedConcepts = activeConcepts.filter(concept => approvedCreatives.includes(concept.index))
    const approvedImages = generatedImages.filter(image => approvedConcepts.some(concept => concept.id === image.conceptId))

    if (!strategyApproved) {
      setVideoError('Aprove a estratégia antes de gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
      return
    }

    if (!storyboardApproved) {
      setVideoError('Aprove o storyboard antes de gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
      return
    }

    if (!approvedConcepts.length || !approvedImages.length) {
      setVideoError('Antes de gerar o vídeo, aprove pelo menos uma imagem.')
      setVideoState(videoUiStatuses.error)
      return
    }

    const nextVersion = videoVersions.length + 1

    setVideoState(videoUiStatuses.generating)
    setVideoError('')
    setVideoApproved(false)

    try {
      const videoInput = buildVideoGenerationInput({
        product: selectedProduct,
        plan: activePlan,
        model: selectedModel,
        concepts: activeConcepts,
        approvedIndexes: approvedCreatives,
        generatedImages,
        version: nextVersion,
      })

      if (!videoInput) {
        throw new Error('Não foi possível preparar o prompt do vídeo a partir da imagem aprovada.')
      }

      const video = await generateVideo(videoInput)
      setVideoVersions(current => [...current, video])
      setSelectedVideoVersionId(video.id)
      setCopyVersion(nextVersion)
      setCopyDraft(buildCopy(video, nextVersion))
      setVideoState(videoUiStatuses.generated)
      recordLearningEvent(learningEventTypes.videoGenerated, { productId: selectedProduct.id, strategyId: videoInput.strategyId, assetId: video.id, metadata: { version: video.version, status: video.status } })
    } catch (error) {
      setVideoError(error.message || 'Não foi possível gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
    }
  }

  const handleUseVideo = () => {
    if (!selectedVideo) {
      return
    }

    setVideoApproved(true)
    setVideoState(videoUiStatuses.approved)
    recordLearningEvent(learningEventTypes.videoApproved, { productId: selectedProduct.id, assetId: selectedVideo.id, metadata: { version: selectedVideo.version } })
  }

  const handleEditVideo = async prompt => {
    if (!selectedVideo?.interactionId || !prompt?.trim()) {
      setVideoError('Informe o que deve mudar no vídeo aprovado.')
      return
    }

    const nextVersion = videoVersions.length + 1
    setVideoState(videoUiStatuses.generating)
    setVideoError('')
    setVideoApproved(false)

    try {
      const videoInput = buildVideoGenerationInput({
        product: selectedProduct,
        plan: activePlan,
        model: selectedModel,
        concepts: activeConcepts,
        approvedIndexes: approvedCreatives,
        generatedImages,
        version: nextVersion,
      })
      const video = await editVideo({ ...videoInput, prompt: prompt.trim() }, selectedVideo.interactionId)
      setVideoVersions(current => [...current, video])
      setSelectedVideoVersionId(video.id)
      setCopyVersion(nextVersion)
      setCopyDraft(buildCopy(video, nextVersion))
      setVideoState(videoUiStatuses.generated)
      recordLearningEvent(learningEventTypes.videoEdited, { productId: selectedProduct.id, strategyId: videoInput.strategyId, assetId: video.id, metadata: { version: video.version, previousInteractionId: selectedVideo.interactionId } })
    } catch (error) {
      setVideoError(error.message || 'Não foi possível editar o vídeo.')
      setVideoState(videoUiStatuses.error)
    }
  }

  const handleRejectVideo = reason => {
    setVideoApproved(false)
    setVideoError(`Vídeo rejeitado: ${reason || 'Outro'}. Ajuste a instrução e gere uma nova versão.`)
    setVideoState(videoUiStatuses.error)
  }

  const handleImproveCopy = () => {
    if (!selectedVideo) {
      return
    }

    const nextCopyVersion = copyVersion + 1
    setCopyVersion(nextCopyVersion)
    setCopyDraft(buildCopy(selectedVideo, nextCopyVersion))
  }

  const handleSaveContent = () => {
    if (!selectedProduct || !activePlan || !selectedVideo || !copyDraft || !videoApproved) {
      return
    }

    const approvedConcept = activeConcepts.find(concept => approvedCreatives.includes(concept.index)) || null
    const approvedImage = approvedConcept
      ? generatedImages
        .filter(image => image.conceptId === approvedConcept.id)
        .sort((a, b) => (b.version || 1) - (a.version || 1))[0] || null
      : null

    const campaign = createCampaign({
      product: selectedProduct,
      strategy: activePlan.selectedStrategy,
      concept: approvedConcept,
      imageVersion: approvedImage,
      videoVersion: selectedVideo,
      copy: copyDraft,
    })
    const content = createContentRecord({
      workspaceId: workspace.id,
      product: selectedProduct,
      analysis,
      plan: activePlan,
      approvedImage,
      approvedConcept,
      storyboard: storyboardScenes,
      selectedVideo,
      copy: copyDraft,
      campaign,
      results: createEmptyMetrics(),
    })

    saveContent(content)
    recordLearningEvent(learningEventTypes.campaignCreated, { productId: selectedProduct.id, strategyId: campaign.strategyId, campaignId: campaign.id, assetId: selectedVideo.id })
    setPage('conteudos')
  }

  const navigate = id => {
    if (id === 'criativos' && !strategyApproved) {
      goToStrategyStep()
      return
    }

    setPage(id)
    setMenuOpen(false)
  }

  const content = {
    dashboard: <Dashboard productsList={productsList} savedContents={savedContents} draftSnapshot={draftSnapshot} onOpenRadar={() => navigate('radar')} onOpenCreation={() => navigate('radar')} onOpenContents={() => navigate('conteudos')} onContinueDraft={applyDraftSnapshot} onSelectProduct={selectProduct} favoriteProductIds={favoriteProductIds} onToggleFavorite={toggleFavoriteProduct} />,
    radar: <ProductManager embedded onSelectProduct={selectProduct} />,
    campanhas: <Campaigns aiPlanStatus={aiPlanStatus} aiPlanError={aiPlanError} selectedProduct={selectedProduct} models={models} selectedModelId={selectedModelId} onSelectModel={setSelectedModelId} selectedFormat={selectedFormat} creationMode={creationMode} setCreationMode={setCreationMode} contentObjective={contentObjective} setContentObjective={setContentObjective} plan={activePlan} concepts={activeConcepts} analysis={analysis} currentStep={currentStep} approvedCreatives={approvedCreatives} generatedImages={generatedImages} strategyApproved={strategyApproved} onApplyRecommendation={applyAiRecommendation} onOpenManual={openManual} onSelectFormat={handleSelectFormat} onSelectStrategy={handleSelectStrategy} onApproveStrategy={approveStrategy} storyboardScenes={storyboardScenes} storyboardApproved={storyboardApproved} onApproveStoryboard={approveStoryboard} videoState={videoState} videoError={videoError} videoVersions={videoVersions} selectedVideo={selectedVideo} selectedVideoVersionId={selectedVideoVersionId} onSelectVideoVersion={setSelectedVideoVersionId} videoApproved={videoApproved} onGenerateVideo={handleGenerateVideo} onEditVideo={handleEditVideo} onRejectVideo={handleRejectVideo} onUseVideo={handleUseVideo} copyDraft={copyDraft} onImproveCopy={handleImproveCopy} onSaveContent={handleSaveContent} onOpenRadar={() => navigate('radar')} onSelectProduct={selectProduct} />,
    criativos: <Creatives selectedProduct={selectedProduct} selectedModel={selectedModel} plan={activePlan} currentStep={currentStep} setCurrentStep={setCurrentStep} approvedCreatives={approvedCreatives} setApprovedCreatives={setApprovedCreatives} generatedImages={generatedImages} setGeneratedImages={setGeneratedImages} generationRecords={generationRecords} setGenerationRecords={setGenerationRecords} setPage={navigate} strategyApproved={strategyApproved} onReturnToStrategy={goToStrategyStep} onConceptApprovalChange={resetVideoProgress} onOpenRadar={() => navigate('radar')} />,
    conteudos: <ContentsLibraryPage contents={savedContents} currentDraft={draftSnapshot} onContinueDraft={applyDraftSnapshot} onUpdateContent={updateContent} />,
    resultados: <Results savedContents={savedContents} onUpdateContent={updateContent} onOpenContents={() => navigate('conteudos')} />,
    modelos: <ModelLibraryPage models={models} selectedModelId={selectedModelId} onSelectModel={setSelectedModelId} onSaveModel={saveModel} onToggleModel={toggleModel} onDeleteModel={deleteModel} />,
    configuracoes: <SettingsPage workspace={workspace} providers={providers} products={productsList} modelBases={models} creationModes={creationModes} objectiveOptions={objectiveOptions} formats={formats} creationMode={creationMode} contentObjective={contentObjective} selectedFormat={selectedFormat} onChangeCreationMode={setCreationMode} onChangeObjective={setContentObjective} onChangeFormat={setSelectedFormat} onSaveProvider={saveProvider} onRemoveProvider={removeProvider} />,
  }[page] || <Dashboard productsList={productsList} savedContents={savedContents} draftSnapshot={draftSnapshot} onOpenRadar={() => navigate('radar')} onOpenCreation={() => navigate('campanhas')} onOpenContents={() => navigate('conteudos')} onContinueDraft={applyDraftSnapshot} onSelectProduct={selectProduct} favoriteProductIds={favoriteProductIds} onToggleFavorite={toggleFavoriteProduct} />

  return <div className="app-shell">
    <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark">1M</div><div><strong>Achados em 1 Min</strong><span>IA para conteúdo</span></div></div>
      <nav>{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'nav-item active' : 'nav-item'} onClick={() => navigate(id)} type="button"><Icon size={18} /><span>{label}</span></button>)}</nav>
      <div className="sidebar-footer"><span>V0.9</span><small>IA trabalha. Você aprova.</small></div>
    </aside>
    {menuOpen && <button className="sidebar-backdrop" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} type="button" />}
    <main className="main-content">
      <button className="mobile-menu" onClick={() => setMenuOpen(true)} type="button" aria-label="Abrir menu"><Menu size={21} /></button>
      {content}
    </main>
  </div>
}
