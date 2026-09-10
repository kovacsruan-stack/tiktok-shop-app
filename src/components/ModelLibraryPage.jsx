import { useState } from 'react'
import { Check, ImagePlus, Pencil, Power, Trash2, UserRound, X } from 'lucide-react'

function createDraft(model = {}) {
  return {
    name: model.name || '',
    description: model.description || '',
    characteristics: (model.characteristics || []).join(', '),
    rules: (model.rules || []).join(', '),
  }
}

function readImages(files) {
  return Promise.all([...files].map(file => new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = () => resolve({ id: `${file.name}-${file.size}-${file.lastModified}`, src: reader.result, alt: file.name })
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  }))).then(images => images.filter(Boolean))
}

export default function ModelLibraryPage({ models, selectedModelId, onSelectModel, onSaveModel, onToggleModel, onDeleteModel }) {
  const [editingModel, setEditingModel] = useState(null)
  const [draft, setDraft] = useState(createDraft())
  const [pendingImages, setPendingImages] = useState([])
  const [error, setError] = useState('')

  const openNew = () => {
    setEditingModel({ id: '', images: [], primaryImageId: '' })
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

  const closeEditor = () => setEditingModel(null)

  const save = () => {
    const name = draft.name.trim()
    if (!name) {
      setError('Informe um nome para o modelo.')
      return
    }

    const images = [...(editingModel.images || []), ...pendingImages]
    onSaveModel({
      ...editingModel,
      id: editingModel.id || `model-${Date.now()}`,
      name,
      description: draft.description.trim(),
      characteristics: draft.characteristics.split(',').map(item => item.trim()).filter(Boolean),
      rules: draft.rules.split(',').map(item => item.trim()).filter(Boolean),
      references: images,
      primaryImageId: editingModel.primaryImageId || images[0]?.id || '',
      status: editingModel.status || 'active',
      createdAt: editingModel.createdAt || new Date().toISOString(),
    })
    closeEditor()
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
    <header className="page-header">
      <div>
        <span className="eyebrow">MODELOS</span>
        <h1>Biblioteca de modelos</h1>
        <p>Referências visuais reutilizáveis para manter consistência entre campanhas.</p>
      </div>
      <button className="primary" onClick={openNew} type="button"><UserRound size={17} /> Novo modelo</button>
    </header>

    <div className="model-library-grid">
      {models.map(model => {
        const images = model.references || []
        const primary = images.find(image => image.id === model.primaryImageId) || images[0]
        const selected = selectedModelId === model.id
        return <article className={`model-library-card ${selected ? 'selected' : ''}`} key={model.id}>
          <div className="model-library-image">{primary?.src ? <img src={primary.src} alt={primary.alt || model.name} /> : <UserRound size={48} />}</div>
          <div className="model-library-body">
            <div className="model-library-heading"><div><span className="eyebrow">{model.status === 'active' ? 'ATIVO' : 'INATIVO'}</span><h2>{model.name}</h2></div><span className="pill">{images.length} referência(s)</span></div>
            <p>{model.description || 'Sem descrição ainda.'}</p>
            <div className="tag-row">{(model.characteristics || []).map(item => <span key={item}>{item}</span>)}</div>
            <div className="model-library-actions"><button className={selected ? 'primary' : 'secondary'} onClick={() => onSelectModel(model.id)} type="button"><Check size={15} /> {selected ? 'Selecionado' : 'Usar na campanha'}</button><button className="secondary" onClick={() => openEdit(model)} type="button"><Pencil size={15} /> Editar</button><button className="icon-button" onClick={() => onToggleModel(model.id)} type="button" aria-label={model.status === 'active' ? 'Desativar modelo' : 'Ativar modelo'}><Power size={16} /></button><button className="icon-button" onClick={() => onDeleteModel(model.id)} type="button" aria-label="Excluir modelo"><Trash2 size={16} /></button></div>
          </div>
        </article>
      })}
    </div>

    {editingModel && <div className="integration-dialog-backdrop" role="presentation"><div className="integration-dialog model-dialog" role="dialog" aria-modal="true" aria-label="Editar modelo">
      <div className="integration-dialog-head"><div><span className="eyebrow">MODELO VISUAL</span><h3>{editingModel.id ? 'Editar modelo' : 'Novo modelo'}</h3><p>As referências ficam salvas localmente neste workspace.</p></div><button className="icon-button" onClick={closeEditor} type="button" aria-label="Fechar"><X size={18} /></button></div>
      <label className="integration-field"><span>Nome</span><input value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} placeholder="Modelo Lifestyle 01" /></label>
      <label className="integration-field"><span>Descrição / perfil</span><textarea value={draft.description} onChange={event => setDraft(current => ({ ...current, description: event.target.value }))} placeholder="Perfil visual e contexto de uso" /></label>
      <label className="integration-field"><span>Características visuais</span><input value={draft.characteristics} onChange={event => setDraft(current => ({ ...current, characteristics: event.target.value }))} placeholder="Natural, casual, luz suave" /></label>
      <label className="integration-field"><span>Regras de consistência</span><input value={draft.rules} onChange={event => setDraft(current => ({ ...current, rules: event.target.value }))} placeholder="Preservar identidade, variar pose" /></label>
      <label className="model-upload"><ImagePlus size={17} /><span>Adicionar fotos de referência</span><input type="file" accept="image/*" multiple onChange={async event => setPendingImages(await readImages(event.target.files))} /></label>
      {(editingModel.references || []).length + pendingImages.length > 0 && <div className="model-reference-grid">{[...(editingModel.references || []), ...pendingImages].map(image => <div className="model-reference-item" key={image.id}><img src={image.src} alt={image.alt || 'Referência do modelo'} /><button className="icon-button" onClick={() => removeImage(image.id)} type="button" aria-label="Remover referência"><X size={13} /></button><button className="filter" onClick={() => setPrimaryImage(image.id)} type="button">{editingModel.primaryImageId === image.id ? 'Principal' : 'Definir principal'}</button></div>)}</div>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="integration-dialog-actions"><button className="secondary" onClick={closeEditor} type="button">Cancelar</button><button className="primary" onClick={save} type="button"><Check size={15} /> Salvar modelo</button></div>
    </div></div>}
  </div>
}
