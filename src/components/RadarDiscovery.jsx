import { useMemo, useState } from 'react'
import { Bot, ChevronRight, Package, RefreshCw, Search } from 'lucide-react'
import { discoverProducts } from '../data/discovery'
import { products as mockProducts } from '../data/mockData'

const filters = [
  { id: 'all', label: 'Melhor oportunidade' },
  { id: 'trend', label: 'Em alta' },
  { id: 'video', label: 'Melhor para vídeo' },
]

function Score({ label, value }) {
  return <div className="score-row"><span>{label}</span><div className="score-track"><i style={{ width: `${value}%` }} /></div><strong>{value}</strong></div>
}

function ResearchSignals({ research }) {
  if (!research) return null
  return <div className="research-signals">
    <div className="card-top"><span className="pill">Research IA</span><span className="trend">Confiança {research.confidence}%</span></div>
    <div className="score-list">
      <Score label="Demanda" value={research.demand} />
      <Score label="Demonstração" value={research.demonstrability} />
      <Score label="Diferenciação" value={research.differentiation} />
    </div>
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
      <div><strong>IA encontra. Você aprova.</strong><span>O ranking agora combina pesquisa local, sinais de demanda, conteúdo, negócio e saturação. Fontes externas só entram quando estiverem realmente disponíveis.</span></div>
    </div>

    {products.length ? <div className="product-grid">{products.map(product => <button className="product-card" key={product.id} onClick={() => onSelectProduct?.(product)}>
      <div className="product-thumb"><Package size={30} /></div>
      <div className="product-card-body">
        <div className="card-top"><span className="pill">{product.category}</span><span className="trend">{product.trend}</span></div>
        <h3>{product.name}</h3>
        <p>{product.reason}</p>
        <div className="score-list">
          <Score label="Oportunidade" value={product.opportunity} />
          <Score label="Vídeo IA" value={product.aiVideo} />
          <Score label="Tendência" value={product.trendSignal} />
        </div>
        <ResearchSignals research={product.research} />
        <div className="card-footer"><span className="status">{product.status}</span><ChevronRight size={18} /></div>
      </div>
    </button>)}</div> : <div className="empty-state"><Search size={28} /><strong>Nenhum produto encontrado</strong><span>Tente outro termo ou filtro.</span></div>}
  </div>
}
