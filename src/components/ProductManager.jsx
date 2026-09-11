import { useEffect, useRef, useState } from 'react'
import { Check, ImagePlus, Link, Package, Plus, Search, Sparkles, Trash2, Upload, X } from 'lucide-react'
import { createManualProduct } from '../services/productSources/manualProductSource'
import { importProductFromUrl } from '../services/productSources/productSourceRegistry'
import { discoverProducts, discoverySourceOptions } from '../services/productDiscovery'
import { normalizeProduct } from '../data/productDomain'

const STORAGE_KEY = 'achados-em-1-min:imported-products'

function readProducts() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(stored) ? stored.map(normalizeProduct) : []
  } catch { return [] }
}

function saveProducts(products) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products))
  window.dispatchEvent(new CustomEvent('achados-products-updated'))
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Não foi possível carregar a imagem.'))
    reader.readAsDataURL(file)
  })
}

const emptyForm = { name: '', category: 'Casa', description: '', price: '', url: '', image: '', features: '' }
const categories = ['Todos', 'Casa', 'Tecnologia', 'Lifestyle', 'Beleza', 'Fitness', 'Acessórios']

function ProductResult({ product, onSave }) {
  const imageConfidence = product.sourceMetadata?.imageConfidence || 0
  const score = product.opportunityScore?.score ?? product.opportunity ?? 0
  return <article className="discovery-result-card">
    <div className="discovery-result-image">{product.image ? <img src={product.image} alt={product.name} /> : <Package size={34} />}<span className={imageConfidence >= 80 ? 'discovery-image-badge verified' : 'discovery-image-badge'}>{imageConfidence >= 80 ? <><Check size={12} /> Imagem confirmada</> : 'Imagem encontrada'}</span></div>
    <div className="discovery-result-body">
      <div className="discovery-result-meta"><span>{product.sourceLabel}</span><span>{product.category}</span></div>
      <h3>{product.name}</h3>
      {product.price != null && <strong className="discovery-price">R$ {Number(product.price).toFixed(2).replace('.', ',')}</strong>}
      <div className="discovery-score-line"><strong>{score}</strong><span>Opportunity Score</span><small>{product.opportunityScore?.recommendation || 'Analisar'}</small></div>
      <p>{product.description || 'Produto encontrado em página pública e pronto para análise.'}</p>
      <div className="discovery-result-actions"><button className="primary" onClick={() => onSave(product)} type="button"><Plus size={15} /> Aprovar produto</button>{product.url && <a className="text-button" href={product.url} target="_blank" rel="noreferrer">Ver página</a>}</div>
    </div>
  </article>
}

export default function ProductManager() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('discover')
  const [url, setUrl] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [products, setProducts] = useState(readProducts)
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Todos')
  const [selectedSources, setSelectedSources] = useState(['tiktok', 'shopee'])
  const [limit, setLimit] = useState(8)
  const fileRef = useRef(null)

  useEffect(() => {
    const refresh = () => setProducts(readProducts())
    window.addEventListener('achados-products-updated', refresh)
    window.addEventListener('storage', refresh)
    return () => { window.removeEventListener('achados-products-updated', refresh); window.removeEventListener('storage', refresh) }
  }, [])

  useEffect(() => {
    const openDiscovery = event => {
      const target = event.target instanceof Element ? event.target : null
      if (!target) return
      if (target.closest('.nav-item:nth-child(2), .home-action-grid .home-action-card:nth-child(1)')) {
        event.preventDefault(); event.stopPropagation(); setMode('discover'); setOpen(true)
      }
    }
    document.addEventListener('click', openDiscovery, true)
    return () => document.removeEventListener('click', openDiscovery, true)
  }, [])

  const updateForm = (key, value) => setForm(current => ({ ...current, [key]: value }))
  const handleImage = async event => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setStatus('Selecione um arquivo de imagem.')
    if (file.size > 5 * 1024 * 1024) return setStatus('A imagem deve ter no máximo 5 MB.')
    try { updateForm('image', await fileToDataUrl(file)); setStatus('Imagem carregada.') } catch (error) { setStatus(error.message) }
  }
  const addProduct = product => {
    const normalized = normalizeProduct(product)
    const next = [normalized, ...products.filter(item => item.id !== normalized.id)]
    setProducts(next); saveProducts(next); setResults(current => current.filter(item => item.id !== normalized.id)); setStatus('Produto aprovado e salvo no catálogo.')
  }
  const runDiscovery = async () => {
    if (!selectedSources.length) return setStatus('Selecione pelo menos uma fonte.')
    setLoading(true); setStatus('Pesquisando páginas públicas e procurando imagens reais...'); setResults([])
    try {
      const payload = await discoverProducts({ query, category, sources: selectedSources, limit })
      setResults((payload.products || []).map(normalizeProduct))
      const analysisLabel = payload.analysis ? ` • ${payload.analysis}` : ''
      setStatus(payload.products?.length ? `${payload.products.length} produto(s) com imagem encontrados${analysisLabel}.` : payload.warnings?.join(' ') || 'Nenhum resultado encontrado.')
    } catch (error) { setStatus(error.message || 'Não foi possível executar a pesquisa.') } finally { setLoading(false) }
  }
  const toggleSource = id => setSelectedSources(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id])
  const handleLinkImport = async () => {
    if (!url.trim()) return setStatus('Cole o link do produto.')
    setLoading(true); setStatus('Lendo produto e tentando preencher foto, descrição, preço e categoria...')
    try {
      const result = await importProductFromUrl(url.trim())
      if (!result.ok) return setStatus(result.error?.message || 'Não foi possível importar o produto.')
      if (result.requiresManual) {
        const product = normalizeProduct(result.product)
        setForm(current => ({ ...current, name: product.name || '', category: product.category === 'Não identificada' ? 'Casa' : product.category || 'Casa', description: product.description || '', price: product.price ?? '', url: product.url || url.trim(), image: product.image || '', features: (product.benefits || []).join(', ') }))
        setMode('manual')
        return setStatus(result.warnings?.join(' ') || 'Produto identificado. Revise os campos e salve.')
      }
      addProduct(result.product)
      setUrl('')
    } catch (error) { setStatus(error.message || 'Erro ao importar produto.') } finally { setLoading(false) }
  }
  const handleManualSave = () => {
    if (!form.name.trim()) return setStatus('Informe o nome do produto.')
    const parsedPrice = String(form.price).trim().replace(',', '.')
    const result = createManualProduct({ ...form, name: form.name.trim(), price: parsedPrice ? Number(parsedPrice) : null, image: form.image || null, features: String(form.features || '').split(',').map(item => item.trim()).filter(Boolean) })
    if (!result.ok) return setStatus(result.error?.message || 'Não foi possível salvar o produto.')
    addProduct(result.product)
  }
  const removeProduct = id => { const next = products.filter(product => product.id !== id); setProducts(next); saveProducts(next); setStatus('Produto removido do catálogo.') }

  const useProduct = product => {
    if (!product) return
    const normalized = normalizeProduct(product)
    const radarButton = document.querySelector('.nav-item:nth-child(2)')
    setOpen(false)
    if (radarButton) radarButton.click()
    window.setTimeout(() => {
      const cards = [...document.querySelectorAll('.opportunity-card')]
      const card = cards.find(item => item.textContent?.includes(normalized.name))
      const selectButton = card?.querySelector('.opportunity-actions .primary')
      if (selectButton) {
        selectButton.click()
        return
      }
      setStatus('Produto salvo. Abra Encontrar produtos para selecioná-lo.')
    }, 180)
  }

  return <>
    <button className="product-manager-fab" onClick={() => { setMode('discover'); setOpen(true) }} type="button" aria-label="Abrir radar de produtos"><Search size={17} /> <span>Achar produtos</span></button>
    {open && <div className="product-manager-backdrop" onClick={() => setOpen(false)}>
      <aside className="product-manager product-radar-manager" onClick={event => event.stopPropagation()}>
        <div className="product-manager-header"><div><span className="eyebrow">RADAR DE PRODUTOS</span><h2>Achar produtos</h2><p>A IA pesquisa páginas públicas, prioriza produtos com imagem real e só depois calcula o score.</p></div><button className="icon-button" onClick={() => setOpen(false)} type="button" aria-label="Fechar"><X size={19} /></button></div>
        <div className="product-manager-tabs">
          <button className={mode === 'discover' ? 'filter active' : 'filter'} onClick={() => setMode('discover')} type="button"><Sparkles size={15} /> Achar produtos</button>
          <button className={mode === 'link' ? 'filter active' : 'filter'} onClick={() => setMode('link')} type="button"><Link size={15} /> Por link</button>
          <button className={mode === 'manual' ? 'filter active' : 'filter'} onClick={() => setMode('manual')} type="button"><Plus size={15} /> Manual</button>
        </div>
        {mode === 'discover' && <section className="discovery-panel">
          <div className="discovery-source-grid">{discoverySourceOptions.map(source => <label className={selectedSources.includes(source.id) ? 'discovery-source active' : 'discovery-source'} key={source.id}><input type="checkbox" checked={selectedSources.includes(source.id)} onChange={() => toggleSource(source.id)} /><span><strong>{source.label}</strong><small>{source.description}</small></span></label>)}</div>
          <div className="discovery-controls"><label>O que procurar<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Ex.: produto viral para casa" onKeyDown={event => { if (event.key === 'Enter') runDiscovery() }} /></label><label>Categoria<select value={category} onChange={event => setCategory(event.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label><label>Quantidade<select value={limit} onChange={event => setLimit(Number(event.target.value))}><option value="5">5</option><option value="8">8</option><option value="12">12</option></select></label></div>
          <button className="primary full" onClick={runDiscovery} disabled={loading} type="button"><Search size={16} /> {loading ? 'Pesquisando...' : 'Achar oportunidades'}</button>
          <div className="discovery-priority"><ImagePlus size={17} /><span><strong>Prioridade: imagem real</strong> Produtos sem imagem confiável ficam fora do ranking principal.</span></div>
          {results.length > 0 && <div className="discovery-results"><div className="product-manager-list-header"><strong>Resultados encontrados</strong><span>{results.length}</span></div>{results.map(product => <ProductResult key={product.id} product={product} onSave={addProduct} />)}</div>}
        </section>}
        {mode === 'link' && <section className="product-manager-form"><label>Link do produto<input value={url} onChange={event => setUrl(event.target.value)} placeholder="Cole aqui o link do produto" inputMode="url" /></label><button className="primary full" onClick={handleLinkImport} disabled={loading} type="button"><Link size={16} /> {loading ? 'Importando...' : 'Ler produto'}</button><small>O servidor tenta extrair automaticamente foto, descrição, preço, categoria e metadados públicos. Se a página bloquear parte da leitura, os dados encontrados continuam editáveis.</small></section>}
        {mode === 'manual' && <section className="product-manager-form"><label>Nome do produto<input value={form.name} onChange={event => updateForm('name', event.target.value)} placeholder="Ex.: Mini aspirador portátil" /></label><div className="product-manager-two-col"><label>Categoria<select value={form.category} onChange={event => updateForm('category', event.target.value)}><option>Casa</option><option>Tecnologia</option><option>Lifestyle</option><option>Beleza</option><option>Fitness</option><option>Acessórios</option></select></label><label>Preço<input value={form.price} onChange={event => updateForm('price', event.target.value)} placeholder="0,00" inputMode="decimal" /></label></div><label>Descrição<textarea value={form.description} onChange={event => updateForm('description', event.target.value)} placeholder="Descreva o produto" rows="3" /></label><label>Link do produto<input value={form.url} onChange={event => updateForm('url', event.target.value)} placeholder="https://..." inputMode="url" /></label><label>Características<input value={form.features} onChange={event => updateForm('features', event.target.value)} placeholder="Ex.: portátil, sem fio, recarregável" /></label><div className="product-image-upload"><input ref={fileRef} type="file" accept="image/*" onChange={handleImage} hidden />{form.image ? <div className="product-image-preview"><img src={form.image} alt="Prévia do produto" /><button className="icon-button" onClick={() => updateForm('image', '')} type="button" aria-label="Remover imagem"><X size={16} /></button></div> : <button className="upload-zone" onClick={() => fileRef.current?.click()} type="button"><ImagePlus size={24} /><strong>Enviar imagem do produto</strong><span>PNG, JPG ou WEBP • até 5 MB</span></button>}{!form.image && <button className="secondary full" onClick={() => fileRef.current?.click()} type="button"><Upload size={16} /> Escolher imagem</button>}</div><button className="primary full" onClick={handleManualSave} type="button"><Plus size={16} /> Salvar produto</button></section>}
        {status && <div className="product-manager-status" role="status">{status}</div>}
        <section className="product-manager-list"><div className="product-manager-list-header"><strong>Catálogo de produtos</strong><span>{products.length}</span></div>{products.length ? products.map(product => <div className="product-manager-item" key={product.id}><div className="product-manager-item-image">{product.image ? <img src={product.image} alt="" /> : <Package size={18} />}</div><div className="product-manager-item-info"><strong>{product.name}</strong><small>{product.sourceLabel || product.category} {product.price != null ? `• R$ ${Number(product.price).toFixed(2).replace('.', ',')}` : ''}</small></div><button className="secondary product-manager-use" onClick={() => useProduct(product)} type="button"><Check size={15} /> Usar</button><button className="danger-icon" onClick={() => removeProduct(product.id)} type="button" aria-label={`Excluir ${product.name}`} title="Excluir produto"><Trash2 size={17} /></button></div>) : <div className="product-manager-empty"><Package size={24} /><span>Seu catálogo ainda está vazio.</span></div>}</section>
      </aside>
    </div>}
  </>
}
