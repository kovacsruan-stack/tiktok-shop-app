import { useState } from 'react'
import { Check, ExternalLink, Image as ImageIcon, Search, Sparkles, X } from 'lucide-react'

const sourceOptions = [
  { id: 'tiktok', label: 'TikTok Shop' },
  { id: 'shopee', label: 'Shopee' },
  { id: 'mercadoLivre', label: 'Mercado Livre' },
  { id: 'web', label: 'Web' },
]

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com') ? 'https://achadosem1min.netlify.app' : '')

function scoreLabel(score) {
  if (score >= 85) return 'Excelente oportunidade'
  if (score >= 70) return 'Boa oportunidade'
  return 'Para observar'
}

export default function ProductRadarAI() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Todos')
  const [sources, setSources] = useState(['tiktok', 'shopee'])
  const [limit, setLimit] = useState(8)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState([])
  const [warnings, setWarnings] = useState([])
  const [analysis, setAnalysis] = useState('')

  const toggleSource = id => {
    setSources(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  }

  const discover = async () => {
    if (!sources.length) {
      setError('Selecione pelo menos uma fonte.')
      return
    }
    setLoading(true)
    setError('')
    setWarnings([])
    try {
      const response = await fetch(`${API_BASE_URL}/api/discovery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, category, sources, limit }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload.ok) throw new Error(payload?.error?.message || 'Não foi possível pesquisar produtos agora.')
      setResults(payload.products || [])
      setWarnings(payload.warnings || [])
      setAnalysis(payload.analysis || '')
    } catch (requestError) {
      setError(requestError.message || 'Erro ao pesquisar produtos.')
    } finally {
      setLoading(false)
    }
  }

  return <>
    <button className="product-radar-ai-trigger" onClick={() => setOpen(true)} type="button">
      <Search size={17} />
      <span>Achar produtos com IA</span>
    </button>

    {open && <div className="product-radar-ai-overlay" role="dialog" aria-modal="true" aria-label="Radar de produtos com IA">
      <div className="product-radar-ai-panel">
        <header className="product-radar-ai-header">
          <div>
            <span className="eyebrow">ACHADOS EM 1 MIN</span>
            <h2>Achar produtos</h2>
            <p>Pesquisa pública sem API de marketplace. A prioridade é encontrar uma imagem real e utilizável.</p>
          </div>
          <button className="product-radar-ai-close" onClick={() => setOpen(false)} type="button" aria-label="Fechar"><X size={20} /></button>
        </header>

        <section className="product-radar-ai-controls">
          <label>O que procurar<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Ex.: produtos para casa, organização, beleza..." /></label>
          <label>Categoria<select value={category} onChange={event => setCategory(event.target.value)}><option>Todos</option><option>Casa</option><option>Beleza</option><option>Tecnologia</option><option>Fitness</option><option>Pet</option><option>Acessórios</option></select></label>
          <label>Quantidade<select value={limit} onChange={event => setLimit(Number(event.target.value))}><option value={5}>5</option><option value={8}>8</option><option value={10}>10</option><option value={15}>15</option></select></label>
        </section>

        <section className="product-radar-ai-sources">
          <strong>Onde procurar</strong>
          <div>{sourceOptions.map(source => <button key={source.id} className={sources.includes(source.id) ? 'selected' : ''} onClick={() => toggleSource(source.id)} type="button"><Check size={15} />{source.label}</button>)}</div>
        </section>

        <button className="product-radar-ai-search" disabled={loading} onClick={discover} type="button"><Sparkles size={18} />{loading ? 'Pesquisando produtos e imagens...' : 'Encontrar oportunidades'}</button>

        {error && <div className="product-radar-ai-error">{error}</div>}
        {warnings.map(warning => <div className="product-radar-ai-warning" key={warning}>{warning}</div>)}
        {analysis && <div className="product-radar-ai-analysis">Análise: {analysis}</div>}

        <section className="product-radar-ai-results">
          {results.length === 0 && !loading && <div className="product-radar-ai-empty"><ImageIcon size={28} /><strong>Ainda não encontramos produtos</strong><span>Escolha as fontes e faça uma busca. Produtos sem imagem confiável ficam fora do ranking principal.</span></div>}
          {results.map(product => <article className="product-radar-ai-card" key={product.id}>
            <div className="product-radar-ai-image">{product.image ? <img src={product.image} alt={product.name} loading="lazy" /> : <ImageIcon size={32} />}<span>Imagem {product.sourceMetadata?.imageConfidence >= 80 ? 'confirmada' : 'encontrada'}</span></div>
            <div className="product-radar-ai-card-body">
              <div className="product-radar-ai-meta"><span>{product.sourceLabel || product.source}</span><strong>{product.opportunityScore?.score ?? 0}/100</strong></div>
              <h3>{product.name}</h3>
              {product.price !== null && product.price !== undefined && <p className="product-radar-ai-price">{product.currency === 'BRL' ? 'R$' : product.currency} {Number(product.price).toFixed(2).replace('.', ',')}</p>}
              <p>{product.reason || scoreLabel(product.opportunityScore?.score || 0)}</p>
              <div className="product-radar-ai-card-actions"><button type="button" onClick={() => navigator.clipboard?.writeText(product.url || '')}>Copiar link</button>{product.url && <a href={product.url} target="_blank" rel="noreferrer">Ver produto <ExternalLink size={14} /></a>}</div>
            </div>
          </article>)}
        </section>
      </div>
    </div>}
  </>
}
