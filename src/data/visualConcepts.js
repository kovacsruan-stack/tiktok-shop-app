import { useMemo, useState } from 'react'
import {
  Check,
  Copy,
  Eye,
  LoaderCircle,
  Sparkles,
  X,
} from 'lucide-react'

import { createVisualConceptSet } from '../data/visualConcepts'
import { buildCreativePlan } from '../data/creativeDirector'
import {
  generateImages,
  getImageProviderMode,
} from '../services/imageProvider'

const audioLabels = {
  silent: 'Sem fala',
  speech: 'Com fala',
}

const budgetLabels = {
  economy: 'Economy',
  balanced: 'Balanced',
  quality: 'Quality',
}

export default function VisualConceptsPanel({
  product,
  model,
  formatId,
  approvedCreatives,
  setApprovedCreatives,
}) {
  const [selected, setSelected] = useState(null)
  const [generatedImages, setGeneratedImages] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [strategyApproved, setStrategyApproved] =
    useState(false)

  const creativePlan = useMemo(
    () =>
      buildCreativePlan(
        product,
        formatId,
        model,
      ),
    [product, formatId, model],
  )

  const concepts = useMemo(
    () =>
      createVisualConceptSet(
        product,
        model,
        formatId,
      ),
    [product, model, formatId],
  )

  const approved = approvedCreatives || []

  const toggleApproval = index => {
    setApprovedCreatives(current =>
      current.includes(index)
        ? current.filter(item => item !== index)
        : [...current, index],
    )
  }

  const approveStrategy = () => {
    setStrategyApproved(true)
    setError('')
  }

  const reset = () => {
    setApprovedCreatives([])
    setGeneratedImages([])
    setSelected(null)
    setError('')
    setStrategyApproved(false)
  }

  const handleGenerate = async () => {
    if (!strategyApproved) {
      setError(
        'Aprove a estratégia antes de gerar as imagens.',
      )
      return
    }

    setIsGenerating(true)
    setError('')

    try {
      const selectedConcepts =
        concepts.filter(concept =>
          approved.includes(concept.index),
        )

      const conceptsToGenerate =
        selectedConcepts.length
          ? selectedConcepts
          : concepts

      const images =
        await generateImages(
          conceptsToGenerate,
        )

      setGeneratedImages(images)
    } catch (generationError) {
      setError(
        generationError.message ||
          'Não foi possível gerar as imagens.',
      )
    } finally {
      setIsGenerating(false)
    }
  }

  const getGeneratedSource = generated => {
    if (generated?.url) {
      return generated.url
    }

    if (generated?.b64Json) {
      return `data:image/png;base64,${generated.b64Json}`
    }

    return ''
  }

  return (
    <section className="panel visual-concepts-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">
            V0.5 • CREATIVE DIRECTOR
          </span>

          <h2>
            Defina a estratégia antes de gerar
          </h2>
        </div>

        <Sparkles />
      </div>

      <div className="creative-strategy-card">
        <div className="creative-strategy-header">
          <div>
            <span className="eyebrow">
              ESTRATÉGIA RECOMENDADA
            </span>

            <h3>
              {creativePlan.videoStrategy.sceneLabel}
            </h3>
          </div>

          {strategyApproved && (
            <span className="strategy-approved">
              <Check size={14} />
              Aprovada
            </span>
          )}
        </div>

        <div className="creative-strategy-grid">
          <div className="strategy-item">
            <span>Formato</span>
            <strong>
              {creativePlan.formatId ===
              'uso-real'
                ? 'Uso real'
                : creativePlan.formatId}
            </strong>
          </div>

          <div className="strategy-item">
            <span>Áudio</span>
            <strong>
              {audioLabels[
                creativePlan.audio
              ]}
            </strong>
          </div>

          <div className="strategy-item">
            <span>Cenas</span>
            <strong>
              {creativePlan.sceneCount}
            </strong>
          </div>

          <div className="strategy-item">
            <span>Orçamento</span>
            <strong>
              {budgetLabels[
                creativePlan.budget
              ]}
            </strong>
          </div>

          <div className="strategy-item">
            <span>Duração</span>
            <strong>
              {creativePlan.videoStrategy.duration}
            </strong>
          </div>

          <div className="strategy-item">
            <span>Confiança</span>
            <strong>
              {creativePlan.confidence}%
            </strong>
          </div>
        </div>

        <div className="strategy-summary">
          <div>
            <span>Hook</span>
            <strong>
              {creativePlan.hook}
            </strong>
          </div>

          <div>
            <span>Ação principal</span>
            <strong>
              {creativePlan.action}
            </strong>
          </div>

          <div>
            <span>CTA</span>
            <strong>
              {creativePlan.cta}
            </strong>
          </div>
        </div>

        <div className="strategy-scenes">
          <div className="strategy-scenes-heading">
            <span className="eyebrow">
              ESTRUTURA
            </span>

            <span>
              {creativePlan.sceneCount} cena(s)
            </span>
          </div>

          {creativePlan.videoStrategy.structure.map(
            (scene, index) => (
              <div
                className="strategy-scene"
                key={`${scene}-${index}`}
              >
                <span>
                  {String(index + 1).padStart(
                    2,
                    '0',
                  )}
                </span>

                <div>
                  <strong>
                    Cena {index + 1}
                  </strong>

                  <p>{scene}</p>
                </div>
              </div>
            ),
          )}
        </div>

        <div className="strategy-rationale">
          <span>
            Por que essa estratégia?
          </span>

          <p>
            {creativePlan.rationale}
          </p>

          <small>
            {creativePlan.videoStrategy
              .budgetProfile.description}
          </small>
        </div>

        <div className="strategy-actions">
          <button
            className={
              strategyApproved
                ? 'secondary'
                : 'primary'
            }
            onClick={approveStrategy}
            type="button"
          >
            <Check size={15} />

            {strategyApproved
              ? 'Estratégia aprovada'
              : 'Aprovar estratégia'}
          </button>

          <span>
            A geração visual só fica liberada
            depois desta aprovação.
          </span>
        </div>
      </div>

      <div className="visual-concepts-toolbar">
        <div>
          <strong>
            {approved.length} de{' '}
            {concepts.length} aprovados
          </strong>

          <span>
            {getImageProviderMode() ===
            'api'
              ? 'Provider de imagem conectado.'
              : 'Modo demonstração: provider de imagem em mock.'}
          </span>
        </div>

        <div className="visual-concepts-actions">
          <button
            className="secondary"
            onClick={reset}
            type="button"
          >
            <Sparkles size={15} />
            Nova estratégia
          </button>

          <button
            className="primary"
            onClick={handleGenerate}
            disabled={
              isGenerating ||
              !strategyApproved
            }
            type="button"
          >
            {isGenerating ? (
              <>
                <LoaderCircle
                  className="spin"
                  size={15}
                />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Gerar imagens
              </>
            )}
          </button>
        </div>
      </div>

      {!strategyApproved && (
        <div className="strategy-lock">
          <span>1</span>

          <div>
            <strong>
              Aprove a estratégia primeiro
            </strong>

            <p>
              Depois você escolhe quais
              conceitos visuais devem seguir
              para geração.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="generation-error">
          {error}
        </div>
      )}

      <div className="visual-concepts-grid">
        {concepts.map(concept => {
          const isApproved =
            approved.includes(
              concept.index,
            )

          const generated =
            generatedImages.find(
              image =>
                image.conceptId ===
                concept.id,
            )

          const generatedSource =
            getGeneratedSource(
              generated,
            )

          return (
            <article
              className={`visual-concept-card ${
                isApproved
                  ? 'approved'
                  : ''
              }`}
              key={concept.id}
            >
              <button
                className="visual-concept-preview"
                onClick={() =>
                  setSelected(concept)
                }
                type="button"
              >
                {generatedSource ? (
                  <img
                    src={generatedSource}
                    alt={`Conceito ${
                      concept.index + 1
                    } para ${
                      product.name
                    }`}
                  />
                ) : (
                  <div className="visual-concept-placeholder">
                    <Eye size={30} />

                    <span>
                      {generated
                        ? 'Imagem gerada'
                        : `Prévia ${
                            concept.index +
                            1
                          }`}
                    </span>

                    <small>
                      9:16 •{' '}
                      {concept.variation}
                    </small>
                  </div>
                )}
              </button>

              <div className="visual-concept-body">
                <div className="visual-concept-topline">
                  <span className="pill">
                    {String(
                      concept.index + 1,
                    ).padStart(2, '0')}
                  </span>

                  <strong>
                    {concept.variation}
                  </strong>

                  <b>
                    {concept.score}%
                  </b>
                </div>

                <h3>
                  {concept.scene}
                </h3>

                <p>
                  {concept.framing}
                </p>

                <button
                  className={
                    isApproved
                      ? 'primary full'
                      : 'secondary full'
                  }
                  onClick={() =>
                    toggleApproval(
                      concept.index,
                    )
                  }
                  type="button"
                >
                  {isApproved ? (
                    <>
                      <Check size={15} />
                      Aprovado
                    </>
                  ) : (
                    'Aprovar conceito'
                  )}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {generatedImages.length > 0 && (
        <div className="generation-result">
          <Check size={17} />

          <div>
            <strong>
              {generatedImages.length}{' '}
              imagem(ns) processada(s)
            </strong>

            <span>
              As imagens ficam vinculadas aos
              conceitos aprovados para a
              próxima etapa.
            </span>
          </div>
        </div>
      )}

      {selected && (
        <div
          className="prompt-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Detalhes do conceito"
        >
          <div className="prompt-drawer-head">
            <div>
              <span className="eyebrow">
                PROMPT VISUAL
              </span>

              <h3>
                {selected.scene}
              </h3>
            </div>

            <button
              className="icon-button"
              onClick={() =>
                setSelected(null)
              }
              type="button"
              aria-label="Fechar"
            >
              <X size={18} />
            </button>
          </div>

          <p>
            {selected.prompt}
          </p>

          <button
            className="secondary"
            onClick={() =>
              navigator.clipboard?.writeText(
                selected.prompt,
              )
            }
            type="button"
          >
            <Copy size={15} />
            Copiar prompt
          </button>
        </div>
      )}
    </section>
  )
}
