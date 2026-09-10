import { useMemo, useState } from 'react'
import { Check, Copy, Eye, Sparkles, X } from 'lucide-react'
import { createVisualConceptSet } from '../data/visualConcepts'

export default function VisualConceptsPanel({ product, model, formatId, approvedCreatives, setApprovedCreatives }) {
  const [selected, setSelected] = useState(null)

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
    setSelected(null)
  }

  return (
    <section className="panel visual-concepts-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">V0.4 • CONCEITOS VISUAIS</span>
          <h2>Escolha as imagens que avançam</h2>
        </div>
        <Sparkles />
      </div>

      <div className="visual-concepts-toolbar">
        <div>
          <strong>{approved.length} de {concepts.length} aprovados</strong>
          <span>Apenas conceitos aprovados seguem para o storyboard.</span>
        </div>
        <button className="secondary" onClick={reset} type="button">
          <Sparkles size={15} /> Gerar novas variações
        </button>
      </div>

      <div className="visual-concepts-grid">
        {concepts.map(concept => {
          const isApproved = approved.includes(concept.index)
          return (
            <article className={`visual-concept-card ${isApproved ? 'approved' : ''}`} key={concept.id}>
              <button className="visual-concept-preview" onClick={() => setSelected(concept)} type="button">
                <div className="visual-concept-placeholder">
                  <Eye size={30} />
                  <span>Prévia {concept.index + 1}</span>
                  <small>9:16 • {concept.variation}</small>
                </div>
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

      {selected && (
        <div className="prompt-drawer" role="dialog" aria-modal="true" aria-label="Detalhes do conceito">
          <div className="prompt-drawer-head">
            <div>
              <span className="eyebrow">PROMPT VISUAL</span>
              <h3>{selected.scene}</h3>
            </div>
            <button className="icon-button" onClick={() => setSelected(null)} type="button" aria-label="Fechar">
              <X size={18} />
            </button>
          </div>
          <p>{selected.prompt}</p>
          <button className="secondary" onClick={() => navigator.clipboard?.writeText(selected.prompt)} type="button">
            <Copy size={15} /> Copiar prompt
          </button>
        </div>
      )}
    </section>
  )
}
