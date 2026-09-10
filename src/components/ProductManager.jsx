import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Link, Package, Plus, Trash2, Upload, X } from 'lucide-react'
import { createManualProduct } from '../services/productSources/manualProductSource'
import { importProductFromUrl } from '../services/productSources/productSourceRegistry'
import { normalizeProduct } from '../data/productDomain'

const STORAGE_KEY = 'achados-em-1-min:imported-products'

function readProducts() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(stored) ? stored.map(normalizeProduct) : []
  } catch {
    return []
  }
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

export default function ProductManager() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('link')
  const [url, setUrl] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [products, setProducts] = useState(readProducts)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    const refresh = () => setProducts(readProducts())
    window.addEventListener('achados-products-updated', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('achados-products-updated', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const updateForm = (key, value) => setForm(current => ({ ...current, [key]: value }))

  const handleImage = async event => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setStatus('Selecione um arquivo de imagem.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setStatus('A imagem deve ter no máximo 5 MB.')
      return
    }
    try {
      updateForm('image', await fileToDataUrl(file))
      setStatus('Imagem carregada.')
    } catch (error) {
      setStatus(error.message)
    }
  }

  const addProduct = product => {
    const normalized = normalizeProduct(product)
    const next = [normalized, ...products.filter(item => item.id !== normalized.id)]
    setProducts(next)
    saveProducts(next)
    setOpen(false)
    setUrl('')
    setForm(emptyForm)
    setStatus('Produto salvo no catálogo.')
    window.location.reload()
  }

  const handleLinkImport = async () => {
    if (!url.trim()) {
      setStatus('Cole o link do produto.')
      return
    }
    setLoading(true)
    setStatus('Lendo produto...')
    try {
      const result = await importProductFromUrl(url.trim())
      if (!result.ok) {
        setStatus(result.error?.message || 'Não foi possível importar o produto.')
        return
      }
      if (result.requiresManual) {
        const product = normalizeProduct(result.product)
        setForm(current => ({
          ...current,
          name: product.name || '',
          category: product.category === 'Não identificada' ? 'Casa' : product.category || 'Casa',
          description: product.description || '',
          price: product.price ?? '',
          url: product.url || url.trim(),
          image: product.image || '',
        }))
        setMode('manual')
        setStatus(result.warnings?.join(' ') || 'Complete os dados que faltaram e salve.')
        return
      }
      addProduct(result.product)
    } catch (error) {
      setStatus(error.message || 'Erro ao importar produto.')
    } finally {
      setLoading(false)
    }
  }

  const handleManualSave = () => {
    if (!form.name.trim()) {
      setStatus('Informe o nome do produto.')
      return
    }
    const parsedPrice = String(form.price).trim().replace(',', '.')
    const result = createManualProduct({
      ...form,
      name: form.name.trim(),
      price: parsedPrice ? Number(parsedPrice) : null,
      image: form.image || null,
      features: form.features.split(',').map(item => item.trim()).filter(Boolean),
    })
    if (!result.ok) {
      setStatus(result.error?.message || 'Não foi possível salvar o produto.')
      return
    }
    addProduct(result.product)
  }

  const removeProduct = id => {
    const next = products.filter(product => product.id !== id)
    setProducts(next)
    saveProducts(next)
    setStatus('Produto removido do catálogo.')
    window.location.reload()
  }

  return <>
    <button className="product-manager-fab" onClick={() => setOpen(true)} type="button" aria-label="Cadastrar ou consultar produtos">
      <Package size={17} /> <span>Produtos</span>
    </button>

    {open && <div className="product-manager-backdrop" onClick={() => setOpen(false)}>
      <aside className="product-manager" onClick={event => event.stopPropagation()}>
        <div className="product-manager-header">
          <div><span className="eyebrow">PRODUTOS</span><h2>Produtos</h2><p>Cadastre por link ou manualmente e mantenha seu catálogo salvo em um só lugar.</p></div>
          <button className="icon-button" onClick={() => setOpen(false)} type="button" aria-label="Fechar"><X size={19} /></button>
        </div>

        <div className="product-manager-tabs">
          <button className={mode === 'link' ? 'filter active' : 'filter'} onClick={() => setMode('link')} type="button"><Link size={15} /> Cadastrar por link</button>
          <button className={mode === 'manual' ? 'filter active' : 'filter'} onClick={() => setMode('manual')} type="button"><Plus size={15} /> Cadastrar manualmente</button>
        </div>

        {mode === 'link' ? <section className="product-manager-form">
          <label>Link do produto<input value={url} onChange={event => setUrl(event.target.value)} placeholder="Cole aqui o link do produto" inputMode="url" /></label>
          <button className="primary full" onClick={handleLinkImport} disabled={loading} type="button"><Link size={16} /> {loading ? 'Importando...' : 'Cadastrar produto'}</button>
          <small>Se a página bloquear a leitura automática, o formulário manual será aberto com os dados que foram identificados.</small>
        </section> : <section className="product-manager-form">
          <label>Nome do produto<input value={form.name} onChange={event => updateForm('name', event.target.value)} placeholder="Ex.: Mini aspirador portátil" /></label>
          <div className="product-manager-two-col">
            <label>Categoria<select value={form.category} onChange={event => updateForm('category', event.target.value)}><option>Casa</option><option>Tecnologia</option><option>Lifestyle</option></select></label>
            <label>Preço<input value={form.price} onChange={event => updateForm('price', event.target.value)} placeholder="0,00" inputMode="decimal" /></label>
          </div>
          <label>Descrição<textarea value={form.description} onChange={event => updateForm('description', event.target.value)} placeholder="Descreva o produto" rows="3" /></label>
          <label>Link do produto<input value={form.url} onChange={event => updateForm('url', event.target.value)} placeholder="https://..." inputMode="url" /></label>
          <label>Características<input value={form.features} onChange={event => updateForm('features', event.target.value)} placeholder="Ex.: portátil, sem fio, recarregável" /></label>
          <div className="product-image-upload">
            <input ref={fileRef} type="file" accept="image/*" onChange={handleImage} hidden />
            {form.image ? <div className="product-image-preview"><img src={form.image} alt="Prévia do produto" /><button className="icon-button" onClick={() => updateForm('image', '')} type="button" aria-label="Remover imagem"><X size={16} /></button></div> : <button className="upload-zone" onClick={() => fileRef.current?.click()} type="button"><ImagePlus size={24} /><strong>Enviar imagem do produto</strong><span>PNG, JPG ou WEBP • até 5 MB</span></button>}
            {!form.image && <button className="secondary full" onClick={() => fileRef.current?.click()} type="button"><Upload size={16} /> Escolher imagem</button>}
          </div>
          <button className="primary full" onClick={handleManualSave} type="button"><Plus size={16} /> Salvar produto</button>
        </section>}

        {status && <div className="product-manager-status" role="status">{status}</div>}

        <section className="product-manager-list">
          <div className="product-manager-list-header"><strong>Catálogo de produtos</strong><span>{products.length}</span></div>
          {products.length ? products.map(product => <div className="product-manager-item" key={product.id}>
            <div className="product-manager-item-image">{product.image ? <img src={product.image} alt="" /> : <Package size={18} />}</div>
            <div className="product-manager-item-info"><strong>{product.name}</strong><small>{product.category} {product.price != null ? `• R$ ${Number(product.price).toFixed(2).replace('.', ',')}` : ''}</small></div>
            <button className="danger-icon" onClick={() => removeProduct(product.id)} type="button" aria-label={`Excluir ${product.name}`} title="Excluir produto"><Trash2 size={17} /></button>
          </div>) : <div className="product-manager-empty"><Package size={24} /><span>Seu catálogo ainda está vazio.</span></div>}
        </section>
      </aside>
    </div>}
  </>
}
