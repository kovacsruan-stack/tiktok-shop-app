import { useMemo, useState } from 'react'
import { Check, Copy, Eye, LoaderCircle, Sparkles, X } from 'lucide-react'
import { createVisualConceptSet } from '../data/visualConcepts'
import { generateImages, getImageProviderMode } from '../services/imageProvider'

export default function VisualConceptsPanel({ product, model, formatId, approvedCreatives, setApprovedCreatives }) {
  const [selected, setSelected] = useState(null)
  const [generatedImages, setGeneratedImages] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')

  const concepts = useMemo(
    () => createVisualConceptSet(product, model, formatId),
    [product, model, formatId],
  )

  const approved = approvedCreatives || []

  const toggleApproval = index => {
    setApprovedCreatives(current => current.includes(index)
      ? current.filter(item => item !== index)
      : [...current, index])
  }

  const reset = () => {
    setApprovedCreatives([])
    setGeneratedImages([])
    setSelected(null)
    setError('')
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    setError('')
    try {
      const selectedConcepts = concepts.filter(concept => approved.includes(concept.index))
      const conceptsToGenerate = selectedConcepts.length ? selectedConcepts : concepts
      const images = await generateImages(conceptsToGenerate)
      setGeneratedImages(images)
    } catch (generationError) {
      setError(generationError.message || 'Não foi possível gerar as imagens.')
    } finally {
      setIsGenerating(false)
    }
  }

  const getGeneratedSource = generated => {
    if (generated?.url) return generated.url
    if (generated?.b64Json) return `data:image/png;base64,${generated.b64Json}`
    return ''
  }

  return (
    <section className="panel visual-concepts-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">V0.5 • GERAÇÃO VISUAL</span>
          <h2>Escolha e gere as imagens</h2>
        </div>
        <Sparkles />
      </div>

      <div className="visual-concepts-toolbar">
        <div>
          <strong>{approved.length} de {concepts.length} aprovados</strong>
          <span>{getImageProviderMode() === 'api' ? 'Provider de imagem conectado.' : 'Modo demonstração: provider de imagem em mock.'}</span>
        </div>
        <div className="visual-concepts-actions">
          <button className="secondary" onClick={reset} type="button">
            <Sparkles size={15} /> Novas variações
          </button>
          <button className="primary" onClick={handleGenerate} disabled={isGenerating} type="button">
            {isGenerating ? <><LoaderCircle className="spin" size={15} /> Gerando...</> : <><Sparkles size={15} /> Gerar imagens</>}
          </button>
        </div>
      </div>

      {error && <div className="generation-error">{error}</div>}

      <div className="visual-concepts-grid">
        {concepts.map(concept => {
          const isApproved = approved.includes(concept.index)
          const generated = generatedImages.find(image => image.conceptId === concept.id)
          const generatedSource = getGeneratedSource(generated)
          return (
            <article className={`visual-concept-card ${isApproved ? 'approved' : ''}`} key={concept.id}>
              <button className="visual-concept-preview" onClick={() => setSelected(concept)} type="button">
                {generatedSource ? (
                  <img src={generatedSource} alt={`Conceito ${concept.index + 1} para ${product.name}`} />
                ) : (
                  <div className="visual-concept-placeholder">
                    <Eye size={30} />
                    <span>{generated ? 'Imagem gerada' : `Prévia ${concept.index + 1}`}</span>
                    <small>9:16 • {concept.variation}</small>
                  </div>
                )}
              </button>

              <div className="visual-concept-body">
                <div className="visual-concept-topline">
                  <span className="pill">0{concept.index + 1}</span>
                  <strong>{concept.variation}</strong>
                  <b>{concept.score}%</b>
                </div>
                <h3>{concept.scene}</h3>
                <p>{concept.framing}</p>
                <button
                  className={isApproved ? 'primary full' : 'secondary full'}
                  onClick={() => toggleApproval(concept.index)}
                  type="button"
                >
                  {isApproved ? <><Check size={15} /> Aprovado</> : 'Aprovar conceito'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {generatedImages.length > 0 && (
        <div className="generation-result">
          <Check size={17} />
          <div><strong>{generatedImages.length} imagem(ns) processada(s)</strong><span>As imagens ficam vinculadas aos conceitos aprovados para a próxima etapa.</span></div>
        </div>
      )}

      {selected && (
        <div className="prompt-drawer" role="dialog" aria-modal="true" aria-label="Detalhes do conceito">
          <div className="prompt-drawer-head">
            <div><span className="eyebrow">PROMPT VISUAL</span><h3>{selected.scene}</h3></div>
            <button className="icon-button" onClick={() => setSelected(null)} type="button" aria-label="Fechar"><X size={18} /></button>
          </div>
          <p>{selected.prompt}</p>
          <button className="secondary" onClick={() => navigator.clipboard?.writeText(selected.prompt)} type="button"><Copy size={15} /> Copiar prompt</button>
        </div>
      )}
    </section>
  )
}
