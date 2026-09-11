import { useState } from 'react'
import { Check, ImagePlus, Pencil, Power, Sparkles, Trash2, UserRound, X } from 'lucide-react'

function createDraft(model = {}) {
  return {
    name: model.name || '',
    description: model.description || '',
    characteristics: (model.characteristics || []).join(', '),
    rules: (model.rules || []).join(', '),
  }
}

function compressBlob(blob, sourceId, alt) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(blob)
    const image = new Image()
    image.onload = () => {
      const maxDimension = 1200
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      const finish = quality => canvas.toBlob(output => {
        if (!output) return resolve(null)
        const reader = new FileReader()
        reader.onload = () => resolve({ id: sourceId, src: reader.result, alt })
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(output)
      }, 'image/jpeg', quality)
      finish(0.72)
    }
    image.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
    image.src = url
  })
}

function compressImage(file) {
  return compressBlob(file, `${file.name}-${file.size}-${file.lastModified}`, file.name)
}

function compressDataUrl(image) {
  if (!image?.src?.startsWith('data:image/')) return Promise.resolve(image)
  try {
    const [meta, data] = image.src.split(',')
    const mime = meta.match(/data:(.*?);/)?.[1] || 'image/jpeg'
    const binary = atob(data)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
    return compressBlob(new Blob([bytes], { type: mime }), image.id, image.alt)
  } catch {
    return Promise.resolve(image)
  }
}

function readImages(files) {
  return Promise.all([...files].slice(0, 8).map(compressImage)).then(images => images.filter(Boolean))
}

export default function ModelLibraryPage({ models, selectedModelId, onSelectModel, onSaveModel, onToggleModel, onDeleteModel }) {
  const [editingModel, setEditingModel] = useState(null)
  const [draft, setDraft] = useState(createDraft())
  const [pendingImages, setPendingImages] = useState([])
  const [error, setError] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)

  const openNew = () => {
    setEditingModel({ id: '', references: [], primaryImageId: '' })
    setDraft(createDraft())
    setPendingImages([])
    setError('')
  }

  const openEdit = model => {
    setEditingModel(model)
    setDraft(createDraft(model))
    setPendingImages([])
    setError('')
  }

  const closeEditor = () => {
    setEditingModel(null)
    setPendingImages([])
    setAiLoading(false)
    setSaveLoading(false)
  }

  const allImages = () => [...(editingModel?.references || editingModel?.images || []), ...pendingImages]

  const generateWithAI = async () => {
    const images = allImages()
    if (!images.length) {
      setError('Adicione pelo menos uma foto de referência para a IA analisar.')
      return
    }
    setAiLoading(true)
    setError('')
    try {
      const response = await fetch('/api/models/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ images: images.map(image => image.src).filter(Boolean) }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok || !payload.ok) throw new Error(payload.error?.message || 'Não foi possível analisar as referências.')
      const result = payload.result || {}
      setDraft(current => ({
        name: result.name || current.name,
        description: result.description || current.description,
        characteristics: Array.isArray(result.characteristics) && result.characteristics.length ? result.characteristics.join(', ') : current.characteristics,
        rules: Array.isArray(result.rules) && result.rules.length ? result.rules.join(', ') : current.rules,
      }))
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível gerar os campos com IA.')
    } finally {
      setAiLoading(false)
    }
  }

  const save = async () => {
    const name = draft.name.trim()
    if (!name) {
      setError('Informe um nome para o modelo ou use "Preencher campos com IA".')
      return
    }
    setSaveLoading(true)
    setError('')
    try {
      const sourceImages = allImages()
      const compressedImages = (await Promise.all(sourceImages.map(compressDataUrl))).filter(Boolean)
      const primaryImageId = editingModel.primaryImageId && compressedImages.some(image => image.id === editingModel.primaryImageId)
        ? editingModel.primaryImageId
        : compressedImages[0]?.id || ''
      onSaveModel({
        ...editingModel,
        id: editingModel.id || `model-${Date.now()}`,
        name,
        description: draft.description.trim(),
        characteristics: draft.characteristics.split(',').map(item => item.trim()).filter(Boolean),
        rules: draft.rules.split(',').map(item => item.trim()).filter(Boolean),
        references: compressedImages,
        primaryImageId,
        status: editingModel.status || 'active',
        createdAt: editingModel.createdAt || new Date().toISOString(),
      })
      closeEditor()
    } catch (saveError) {
      setSaveLoading(false)
      setError(saveError.message || 'Não foi possível salvar o modelo. Tente reduzir a quantidade de fotos.')
    }
  }

  const setPrimaryImage = imageId => setEditingModel(current => ({ ...current, primaryImageId: imageId }))
  const removeImage = imageId => {
    setPendingImages(current => current.filter(image => image.id !== imageId))
    setEditingModel(current => ({
      ...current,
      references: (current.references || current.images || []).filter(image => image.id !== imageId),
      primaryImageId: current.primaryImageId === imageId ? '' : current.primaryImageId,
    }))
  }

  return <div className="page">
    <style>{`
      .model-dialog { width:min(100%,680px); max-height:calc(100vh - 40px); overflow-y:auto; overflow-x:hidden; padding:22px; scrollbar-width:thin; }
      .model-dialog .integration-dialog-head { align-items:center; }
      .model-dialog .integration-dialog-head h3 { margin:4px 0 6px; font-size:20px; }
      .model-dialog .integration-dialog-head p { max-width:480px; }
      .model-dialog .integration-field { min-width:0; }
      .model-dialog .integration-field input,.model-dialog .integration-field textarea { width:100%; min-width:0; border:1px solid var(--line); border-radius:12px; background:#111d18; color:var(--text); padding:12px 14px; outline:0; font:inherit; line-height:1.45; box-shadow:none; }
      .model-dialog .integration-field input { min-height:46px; }
      .model-dialog .integration-field textarea { min-height:104px; resize:vertical; }
      .model-dialog .integration-field input:focus,.model-dialog .integration-field textarea:focus { border-color:#3b6a53; box-shadow:0 0 0 3px #b7ff3520; }
      .model-upload { min-height:54px; width:100%; display:flex; align-items:center; gap:10px; padding:12px 14px; border:1px dashed #31503e; border-radius:12px; background:#0d1914; color:var(--accent-2); cursor:pointer; overflow:hidden; }
      .model-upload > span { font-size:12px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
      .model-upload input[type=file] { min-width:0; max-width:100%; color:var(--muted); font-size:11px; }
      .model-ai-button { width:100%; margin-top:8px; }
      .model-ai-hint { display:block; margin-top:7px; color:var(--muted); font-size:12px; line-height:1.4; }
      .model-reference-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; min-width:0; }
      .model-reference-item { position:relative; min-width:0; overflow:hidden; border:1px solid var(--line); border-radius:12px; background:#0a130f; }
      .model-reference-item.primary { border-color:#b7ff35; box-shadow:0 0 0 1px #b7ff3550; }
      .model-reference-item img { display:block; width:100%; aspect-ratio:4/5; object-fit:cover; }
      .model-reference-item > .icon-button { position:absolute; top:7px; right:7px; display:inline-grid; width:28px; height:28px; padding:0; border-radius:8px; background:#08100ddd; color:var(--text); }
      .model-reference-item > .filter { width:calc(100% - 12px); margin:6px; padding:7px 8px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--text); background:#111d18; }
      .model-dialog .form-error { margin-top:-4px; }
      .model-dialog .integration-dialog-actions { position:sticky; bottom:-22px; margin:2px -22px -22px; padding:14px 22px 22px; background:linear-gradient(180deg,#0b141100 0%,#0b1411 28%); }
      @media(max-width:640px){ .integration-dialog-backdrop{padding:10px;align-items:end}.model-dialog{width:100%;max-height:calc(100vh - 20px);padding:18px;border-radius:16px}.model-upload{align-items:flex-start;flex-wrap:wrap}.model-upload input[type=file]{width:100%}.model-reference-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.model-dialog .integration-dialog-actions{bottom:-18px;margin:2px -18px -18px;padding:12px 18px 18px}.model-dialog .integration-dialog-actions .secondary,.model-dialog .integration-dialog-actions .primary{flex:1} }
    `}</style>
    <header className="page-header">
      <div><span className="eyebrow">MODELOS</span><h1>Biblioteca de modelos</h1><p>Referências visuais reutilizáveis para manter consistência entre campanhas.</p></div>
      <button className="primary" onClick={openNew} type="button"><UserRound size={17} /> Novo modelo</button>
    </header>

    <div className="model-library-grid">
      {models.map(model => {
        const images = model.references || []
        const primary = images.find(image => image.id === model.primaryImageId) || images[0]
        const selected = selectedModelId === model.id
        return <article className={`model-library-card ${selected ? 'selected' : ''}`} key={model.id}>
          <div className="model-library-image">{primary?.src ? <img src={primary.src} alt={primary.alt || model.name} /> : <UserRound size={48} />}</div>
          <div className="model-library-body"><div className="model-library-heading"><div><span className="eyebrow">{model.status === 'active' ? 'ATIVO' : 'INATIVO'}</span><h2>{model.name}</h2></div><span className="pill">{images.length} referência(s)</span></div><p>{model.description || 'Sem descrição ainda.'}</p><div className="tag-row">{(model.characteristics || []).map(item => <span key={item}>{item}</span>)}</div><div className="model-library-actions"><button className={selected ? 'primary' : 'secondary'} onClick={() => onSelectModel(model.id)} type="button"><Check size={15} /> {selected ? 'Selecionado' : 'Usar na campanha'}</button><button className="secondary" onClick={() => openEdit(model)} type="button"><Pencil size={15} /> Editar</button><button className="icon-button" onClick={() => onToggleModel(model.id)} type="button" aria-label={model.status === 'active' ? 'Desativar modelo' : 'Ativar modelo'}><Power size={16} /></button><button className="icon-button" onClick={() => onDeleteModel(model.id)} type="button" aria-label="Excluir modelo"><Trash2 size={16} /></button></div></div>
        </article>
      })}
    </div>

    {editingModel && <div className="integration-dialog-backdrop" role="presentation"><div className="integration-dialog model-dialog" role="dialog" aria-modal="true" aria-label="Editar modelo">
      <div className="integration-dialog-head"><div><span className="eyebrow">MODELO VISUAL</span><h3>{editingModel.id ? 'Editar modelo' : 'Novo modelo'}</h3><p>Adicione as fotos base. A IA pode preencher os campos do perfil visual automaticamente.</p></div><button className="icon-button" onClick={closeEditor} type="button" aria-label="Fechar"><X size={18} /></button></div>
      <label className="model-upload"><ImagePlus size={17} /><span>Adicionar fotos de referência (até 8)</span><input type="file" accept="image/*" multiple onChange={async event => { const files = event.target.files; setPendingImages(await readImages(files)); event.target.value = '' }} /></label>
      <button className="secondary model-ai-button" onClick={generateWithAI} disabled={aiLoading || saveLoading || !allImages().length} type="button"><Sparkles size={16} /> {aiLoading ? 'Analisando imagens...' : 'Preencher campos com IA'}</button>
      <small className="model-ai-hint">A IA analisa somente as referências visuais e sugere nome, descrição, características e regras de consistência. Você pode editar tudo antes de salvar.</small>
      {allImages().length > 0 && <div className="model-reference-grid">{allImages().map(image => <div className={`model-reference-item ${editingModel.primaryImageId === image.id ? 'primary' : ''}`} key={image.id}><img src={image.src} alt={image.alt || 'Referência do modelo'} /><button className="icon-button" onClick={() => removeImage(image.id)} type="button" aria-label="Remover referência"><X size={13} /></button><button className="filter" onClick={() => setPrimaryImage(image.id)} type="button">{editingModel.primaryImageId === image.id ? '✓ Principal' : 'Definir principal'}</button></div>)}</div>}
      <label className="integration-field"><span>Nome</span><input value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} placeholder="Ex.: Modelo Lifestyle 01" /></label>
      <label className="integration-field"><span>Descrição / perfil</span><textarea value={draft.description} onChange={event => setDraft(current => ({ ...current, description: event.target.value }))} placeholder="Perfil visual e contexto de uso" /></label>
      <label className="integration-field"><span>Características visuais</span><input value={draft.characteristics} onChange={event => setDraft(current => ({ ...current, characteristics: event.target.value }))} placeholder="Estilo, cabelo, maquiagem, iluminação, enquadramento..." /></label>
      <label className="integration-field"><span>Regras de consistência</span><textarea value={draft.rules} onChange={event => setDraft(current => ({ ...current, rules: event.target.value }))} placeholder="O que deve permanecer consistente nas próximas gerações" /></label>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="integration-dialog-actions"><button className="secondary" onClick={closeEditor} disabled={saveLoading || aiLoading} type="button">Cancelar</button><button className="primary" onClick={save} disabled={saveLoading || aiLoading} type="button"><Check size={15} /> {saveLoading ? 'Salvando...' : 'Salvar modelo'}</button></div>
    </div></div>}
  </div>
}
