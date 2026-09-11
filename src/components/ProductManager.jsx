import { useEffect, useMemo, useRef, useState } from 'react'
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
    <div className="discovery-result-body"><div className="discovery-result-meta"><span>{product.sourceLabel}</span><span>{product.category}</span></div><h3>{product.name}</h3>{product.price != null && <strong className="discovery-price">R$ {Number(product.price).toFixed(2).replace('.', ',')}</strong>}<div className="discovery-score-line"><strong>{score}</strong><span>Opportunity Score</span><small>{product.opportunityScore?.recommendation || 'Analisar'}</small></div><p>{product.description || 'Produto encontrado em página pública e pronto para análise.'}</p><div className="discovery-result-actions"><button className="primary" onClick={() => onSave(product)} type="button"><Plus size={15} /> Aprovar produto</button>{product.url && <a className="text-button" href={product.url} target="_blank" rel="noreferrer">Ver página</a>}</div></div>
  </article>
}

export default function ProductManager({ embedded = false, onSelectProduct }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('catalog')
  const [url, setUrl] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [products, setProducts] = useState(readProducts)
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Todos')
  const [selectedSources, setSelectedSources] = useState(['tiktok', 'shopee', 'mercadolivre', 'web'])
  const [limit, setLimit] = useState(8)
  const [catalogQuery, setCatalogQuery] = useState('')
  const [catalogCategory, setCatalogCategory] = useState('Todos')
  const [catalogSource, setCatalogSource] = useState('Todos')
  const [catalogSort, setCatalogSort] = useState('recent')
  const fileRef = useRef(null)

  useEffect(() => {
    const refresh = () => setProducts(readProducts())
    window.addEventListener('achados-products-updated', refresh)
    window.addEventListener('storage', refresh)
    return () => { window.removeEventListener('achados-products-updated', refresh); window.removeEventListener('storage', refresh) }
  }, [])

  useEffect(() => {
    if (embedded) return undefined
    const openProductsFromNavigation = event => {
      const target = event.target instanceof Element ? event.target : null
      if (!target?.closest('.nav-item:nth-child(2)')) return
      event.preventDefault()
      event.stopPropagation()
      setMode('catalog')
      setOpen(true)
    }
    document.addEventListener('click', openProductsFromNavigation, true)
    return () => document.removeEventListener('click', openProductsFromNavigation, true)
  }, [embedded])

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
      setStatus(payload.products?.length ? `${payload.products.length} produto(s) encontrados${analysisLabel}.` : payload.warnings?.join(' ') || 'Nenhum resultado encontrado.')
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
      setMode('catalog')
    } catch (error) { setStatus(error.message || 'Erro ao importar produto.') } finally { setLoading(false) }
  }
  const handleManualSave = () => {
    if (!form.name.trim()) return setStatus('Informe o nome do produto.')
    const parsedPrice = String(form.price).trim().replace(',', '.')
    const result = createManualProduct({ ...form, name: form.name.trim(), price: parsedPrice ? Number(parsedPrice) : null, image: form.image || null, features: String(form.features || '').split(',').map(item => item.trim()).filter(Boolean) })
    if (!result.ok) return setStatus(result.error?.message || 'Não foi possível salvar o produto.')
    addProduct(result.product)
    setForm(emptyForm)
    setMode('catalog')
  }
  const removeProduct = id => { const next = products.filter(product => product.id !== id); setProducts(next); saveProducts(next); setStatus('Produto removido do catálogo.') }

  const filteredCatalog = useMemo(() => products.filter(product => {
    const text = `${product.name || ''} ${product.description || ''} ${product.category || ''}`.toLowerCase()
    return (!catalogQuery.trim() || text.includes(catalogQuery.trim().toLowerCase())) && (catalogCategory === 'Todos' || product.category === catalogCategory) && (catalogSource === 'Todos' || product.sourceLabel === catalogSource)
  }).sort((a, b) => {
    if (catalogSort === 'score') return (b.opportunityScore?.score || b.opportunity || 0) - (a.opportunityScore?.score || a.opportunity || 0)
    if (catalogSort === 'name') return String(a.name).localeCompare(String(b.name))
    return String(b.sourceMetadata?.discoveredAt || b.createdAt || '').localeCompare(String(a.sourceMetadata?.discoveredAt || a.createdAt || ''))
  }), [catalogCategory, catalogQuery, catalogSort, catalogSource, products])

  const useProduct = product => {
    if (!product) return
    const normalized = normalizeProduct(product)
    if (onSelectProduct) {
      setStatus('Produto selecionado para criação.')
      onSelectProduct(normalized)
      return
    }
    setOpen(false)
    window.setTimeout(() => {
      const radarButton = document.querySelector('.nav-item:nth-child(2)')
      radarButton?.click()
      window.setTimeout(() => {
        const cards = [...document.querySelectorAll('.opportunity-card')]
        const card = cards.find(item => item.textContent?.includes(normalized.name))
        const selectButton = card?.querySelector('.opportunity-actions .primary')
        if (selectButton) selectButton.click()
      }, 250)
    }, 50)
  }

  const content = <div className={embedded ? 'products-library' : 'product-manager product-radar-manager'}>
    <div className="product-manager-header"><div><span className="eyebrow">PRODUTOS</span><h2>{embedded ? 'Seu catálogo de produtos' : 'Achar produtos'}</h2><p>Todos os produtos salvos ficam aqui. Pesquise, importe ou cadastre manualmente e depois escolha qual produto vai para a criação.</p></div>{!embedded && <button className="icon-button" onClick={() => setOpen(false)} type="button" aria-label="Fechar"><X size={19} /></button>}</div>
    <div className="products-top-actions"><button className="primary" onClick={() => setMode('discover')} type="button"><Sparkles size={16} /> Procurar produtos com IA</button><button className="secondary" onClick={() => setMode('link')} type="button"><Link size={16} /> Cadastrar por link</button><button className="secondary" onClick={() => setMode('manual')} type="button"><Plus size={16} /> Cadastrar manualmente</button></div>

    {mode === 'catalog' && <section className="products-catalog-panel">
      <div className="section-head"><div><span className="eyebrow">CATÁLOGO DE PRODUTOS</span><h3>Produtos salvos</h3><p>Filtre e selecione qualquer produto que já foi procurado ou cadastrado.</p></div><button className="primary" onClick={() => setMode('discover')} type="button"><Sparkles size={15} /> Procurar e adicionar mais</button></div>
      <div className="products-catalog-toolbar"><label className="search"><Search size={16} /><input value={catalogQuery} onChange={event => setCatalogQuery(event.target.value)} placeholder="Buscar nos produtos salvos..." /></label><label>Categoria<select value={catalogCategory} onChange={event => setCatalogCategory(event.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label><label>Fonte<select value={catalogSource} onChange={event => setCatalogSource(event.target.value)}><option>Todos</option>{[...new Set(products.map(item => item.sourceLabel).filter(Boolean))].map(item => <option key={item}>{item}</option>)}</select></label><label>Ordenar<select value={catalogSort} onChange={event => setCatalogSort(event.target.value)}><option value="recent">Mais recentes</option><option value="score">Melhor score</option><option value="name">Nome</option></select></label></div>
      <div className="products-catalog-summary"><strong>{filteredCatalog.length} produto(s) salvo(s)</strong><span>Os produtos permanecem no catálogo mesmo depois de atualizar a página.</span></div>
      {filteredCatalog.length ? <div className="products-catalog-grid">{filteredCatalog.map(product => <article className="saved-product-card" key={product.id}><div className="saved-product-image">{product.image ? <img src={product.image} alt={product.name} /> : <Package size={34} />}<span>{product.sourceLabel || 'PRODUTO'}</span></div><div className="saved-product-body"><div className="saved-product-meta"><span>{product.category}</span>{product.price != null && <strong>R$ {Number(product.price).toFixed(2).replace('.', ',')}</strong>}</div><h3>{product.name}</h3><p>{product.description || 'Sem descrição cadastrada.'}</p><div className="saved-product-score"><strong>{product.opportunityScore?.score ?? product.opportunity ?? 0}</strong><span>Opportunity Score</span></div><div className="saved-product-actions"><button className="primary" onClick={() => useProduct(product)} type="button"><Check size={15} /> Usar na criação</button><button className="danger-icon" onClick={() => removeProduct(product.id)} type="button" aria-label={`Excluir ${product.name}`}><Trash2 size={16} /></button></div></div></article>)}</div> : <div className="product-manager-empty"><Package size={30} /><strong>Nenhum produto salvo encontrado.</strong><span>Use uma das opções acima para cadastrar ou procurar produtos.</span></div>}
    </section>}

    {mode === 'discover' && <section className="discovery-panel"><div className="discovery-source-grid">{discoverySourceOptions.map(source => <label className={selectedSources.includes(source.id) ? 'discovery-source active' : 'discovery-source'} key={source.id}><input type="checkbox" checked={selectedSources.includes(source.id)} onChange={() => toggleSource(source.id)} /><span><strong>{source.label}</strong><small>{source.description}</small></span></label>)}</div><div className="discovery-controls"><label>O que procurar<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Ex.: produto viral para casa" onKeyDown={event => { if (event.key === 'Enter') runDiscovery() }} /></label><label>Categoria<select value={category} onChange={event => setCategory(event.target.value)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label><label>Quantidade<select value={limit} onChange={event => setLimit(Number(event.target.value))}><option value="5">5</option><option value="8">8</option><option value="12">12</option></select></label></div><button className="primary full" onClick={runDiscovery} disabled={loading} type="button"><Search size={16} /> {loading ? 'Pesquisando...' : 'Procurar oportunidades'}</button><div className="discovery-priority"><ImagePlus size={17} /><span><strong>Prioridade: imagem real</strong> Produtos sem imagem confiável ficam fora do ranking principal.</span></div>{results.length > 0 && <div className="discovery-results"><div className="product-manager-list-header"><strong>Resultados encontrados</strong><span>{results.length}</span></div>{results.map(product => <ProductResult key={product.id} product={product} onSave={addProduct} />)}</div>}</section>}
    {mode === 'link' && <section className="product-manager-form"><label>Link do produto<input value={url} onChange={event => setUrl(event.target.value)} placeholder="Cole aqui o link do produto" inputMode="url" /></label><button className="primary full" onClick={handleLinkImport} disabled={loading} type="button"><Link size={16} /> {loading ? 'Importando...' : 'Importar produto'}</button><small>O sistema tenta preencher automaticamente foto, descrição, preço, categoria e metadados públicos. O que não for encontrado continua editável.</small></section>}
    {mode === 'manual' && <section className="product-manager-form"><label>Nome do produto<input value={form.name} onChange={event => updateForm('name', event.target.value)} placeholder="Ex.: Mini aspirador portátil" /></label><div className="product-manager-two-col"><label>Categoria<select value={form.category} onChange={event => updateForm('category', event.target.value)}><option>Casa</option><option>Tecnologia</option><option>Lifestyle</option><option>Beleza</option><option>Fitness</option><option>Acessórios</option></select></label><label>Preço<input value={form.price} onChange={event => updateForm('price', event.target.value)} placeholder="0,00" inputMode="decimal" /></label></div><label>Descrição<textarea value={form.description} onChange={event => updateForm('description', event.target.value)} placeholder="Descreva o produto" rows="3" /></label><label>Link do produto<input value={form.url} onChange={event => updateForm('url', event.target.value)} placeholder="https://..." inputMode="url" /></label><label>Características<input value={form.features} onChange={event => updateForm('features', event.target.value)} placeholder="Ex.: portátil, sem fio, recarregável" /></label><div className="product-image-upload"><input ref={fileRef} type="file" accept="image/*" onChange={handleImage} hidden />{form.image ? <div className="product-image-preview"><img src={form.image} alt="Prévia do produto" /><button className="icon-button" onClick={() => updateForm('image', '')} type="button" aria-label="Remover imagem"><X size={16} /></button></div> : <button className="upload-zone" onClick={() => fileRef.current?.click()} type="button"><ImagePlus size={24} /><strong>Enviar imagem do produto</strong><span>PNG, JPG ou WEBP • até 5 MB</span></button>}{!form.image && <button className="secondary full" onClick={() => fileRef.current?.click()} type="button"><Upload size={16} /> Escolher imagem</button>}</div><button className="primary full" onClick={handleManualSave} type="button"><Plus size={16} /> Salvar produto</button></section>}
    {status && <div className="product-manager-status" role="status">{status}</div>}
  </div>

  if (embedded) return content
  return <><button className="product-manager-fab" onClick={() => { setMode('catalog'); setOpen(true) }} type="button" aria-label="Abrir produtos"><Package size={17} /> <span>Produtos</span></button>{open && <div className="product-manager-backdrop product-manager-fullscreen" onClick={() => setOpen(false)}><aside onClick={event => event.stopPropagation()}>{content}</aside></div>}</>
}
