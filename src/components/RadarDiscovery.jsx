import { useMemo, useState } from 'react'
import { Bot, ChevronRight, RefreshCw, Search } from 'lucide-react'
import { discoverProducts } from '../data/discovery'
import { products as mockProducts } from '../data/mockData'

const filters = [
  { id: 'all', label: 'Melhor oportunidade' },
  { id: 'trend', label: 'Em alta' },
  { id: 'video', label: 'Melhor para vídeo' },
]

function escapeSvg(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function buildProductPreview(product) {
  const name = escapeSvg(product.name || 'Produto')
  const category = escapeSvg(product.category || 'Achado')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="520" viewBox="0 0 720 520"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#10251b"/><stop offset="1" stop-color="#254c38"/></linearGradient></defs><rect width="720" height="520" fill="url(#bg)"/><rect x="28" y="28" width="664" height="464" rx="28" fill="#173526" stroke="#355e48"/><rect x="112" y="70" width="496" height="270" rx="34" fill="#254c38"/><circle cx="360" cy="205" r="82" fill="#0b1811" fill-opacity=".75"/><circle cx="360" cy="205" r="55" fill="#b7ff35" fill-opacity=".13"/><path d="M300 280C320 244 340 230 360 230C380 230 400 244 420 280" fill="none" stroke="#e8fff0" stroke-width="12" stroke-linecap="round"/><text x="64" y="392" fill="#8fac9e" font-family="Arial,sans-serif" font-size="18" font-weight="700">PRÉVIA DO PRODUTO • ${category}</text><text x="64" y="432" fill="#f3fff7" font-family="Arial,sans-serif" font-size="28" font-weight="700">${name}</text><text x="64" y="466" fill="#b7ff35" font-family="Arial,sans-serif" font-size="16">Imagem mock contextual • pronta para análise</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function getProductImage(product) {
  const candidate = product?.image || product?.images?.[0]
  if (typeof candidate === 'string' && /^https?:\/\//i.test(candidate)) return candidate
  if (candidate?.url && /^https?:\/\//i.test(candidate.url)) return candidate.url
  return buildProductPreview(product)
}

function Score({ label, value }) {
  return <div className="score-row"><span>{label}</span><div className="score-track"><i style={{ width: `${value}%` }} /></div><strong>{value}</strong></div>
}

function ResearchSignals({ research, visualReadiness }) {
  if (!research) return null
  return <div className="research-signals">
    <div className="card-top"><span className="pill">Research IA</span><span className="trend">Confiança {research.confidence}%</span></div>
    <div className="score-list">
      <Score label="Demanda" value={research.demand} />
      <Score label="Demonstração" value={research.demonstrability} />
      <Score label="Diferenciação" value={research.differentiation} />
    </div>
    <span className="research-gap">Visual: {visualReadiness?.label || 'Preview mock disponível'}</span>
    {research.gaps?.length > 0 && <span className="research-gap">A validar: {research.gaps[0]}</span>}
  </div>
}

export default function RadarDiscovery({ onSelectProduct }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [version, setVersion] = useState(0)

  const products = useMemo(() => {
    const ranked = discoverProducts({ candidates: mockProducts, source: 'mock' })
    const searched = ranked.filter(product => {
      const text = `${product.name} ${product.category} ${product.reason}`.toLowerCase()
      return !query.trim() || text.includes(query.trim().toLowerCase())
    })

    if (filter === 'trend') return [...searched].sort((a, b) => b.trendSignal - a.trendSignal)
    if (filter === 'video') return [...searched].sort((a, b) => b.aiVideo - a.aiVideo)
    return [...searched].sort((a, b) => b.opportunity - a.opportunity)
  }, [filter, query])

  return <div className="page">
    <header className="page-header">
      <div>
        <span className="eyebrow">RADAR • DISCOVERY</span>
        <h1>Oportunidades encontradas pela IA</h1>
        <p>Produtos priorizados por pesquisa, tendência, conteúdo e oportunidade comercial.</p>
      </div>
      <button className="primary" onClick={() => setVersion(value => value + 1)} aria-label={`Atualizar oportunidades ${version}`}><RefreshCw size={17} /> Atualizar oportunidades</button>
    </header>

    <div className="filter-row">
      {filters.map(item => <button key={item.id} className={filter === item.id ? 'filter active' : 'filter'} onClick={() => setFilter(item.id)}>{item.label}</button>)}
    </div>

    <label className="search">
      <Search size={17} />
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar produto..." aria-label="Buscar produto" />
    </label>

    <div className="radar-note">
      <Bot size={18} />
      <div><strong>IA encontra. Você aprova.</strong><span>O ranking combina pesquisa local, sinais de demanda, conteúdo, negócio e saturação. A ausência de uma foto original não reduz o score de oportunidade.</span></div>
    </div>

    {products.length ? <div className="product-grid">{products.map(product => {
      const visualReadiness = product.visualReadiness || { label: product.image ? 'Original' : 'Mock contextual', score: product.image ? 100 : 60 }
      return <button className="product-card" key={product.id} onClick={() => onSelectProduct?.(product)}>
        <div className="product-thumb">
          <img src={getProductImage(product)} alt={`Prévia de ${product.name}`} loading="lazy" />
          {!product.image && <span className="visual-badge">MOCK</span>}
        </div>
        <div className="product-card-body">
          <div className="card-top"><span className="pill">{product.category}</span><span className="trend">{product.trend}</span></div>
          <h3>{product.name}</h3>
          <p>{product.reason}</p>
          <div className="score-list">
            <Score label="Oportunidade" value={product.opportunity} />
            <Score label="Vídeo IA" value={product.aiVideo} />
            <Score label="Tendência" value={product.trendSignal} />
          </div>
          <ResearchSignals research={product.research} visualReadiness={visualReadiness} />
          <div className="card-footer"><span className="status">{product.status}</span><ChevronRight size={18} /></div>
        </div>
      </button>
    })}</div> : <div className="empty-state"><Search size={28} /><strong>Nenhum produto encontrado</strong><span>Tente outro termo ou filtro.</span></div>}
  </div>
}
