import { useMemo, useState } from 'react'
import {
  BarChart3,
  Heart,
  MessageCircle,
  Play,
  ThumbsDown,
  ThumbsUp,
  Video,
  X,
} from 'lucide-react'
import { feedbackReasons } from '../data/contentLibrary'

const filters = ['Todos', 'Em produção', 'Prontos', 'Favoritos']

export default function ContentsLibraryPage({
  contents,
  currentDraft,
  onContinueDraft,
  onUpdateContent,
}) {
  const [activeFilter, setActiveFilter] = useState('Todos')
  const [selectedContentId, setSelectedContentId] = useState('')
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  const filteredContents = useMemo(() => contents.filter(content => {
    if (activeFilter === 'Todos') return true
    if (activeFilter === 'Favoritos') return Boolean(content.feedback?.liked)
    if (activeFilter === 'Prontos') return content.status === 'Pronto'
    return content.status === 'Em produção'
  }), [activeFilter, contents])

  const selectedContent = contents.find(content => content.id === selectedContentId) || null

  const applyFeedback = feedback => {
    if (!selectedContent) return
    onUpdateContent(selectedContent.id, current => ({
      ...current,
      feedback: {
        ...current.feedback,
        ...feedback,
      },
    }))
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">MEUS CONTEÚDOS</span>
          <h1>Biblioteca de conteúdos</h1>
          <p>Organize vídeos, copy, estratégia, feedback e resultados em um só lugar.</p>
        </div>
        {currentDraft && (
          <button className="primary" onClick={onContinueDraft} type="button">
            <Play size={16} />
            Continuar criação
          </button>
        )}
      </header>

      {currentDraft && (
        <section className="panel contents-resume">
          <div>
            <span className="eyebrow">EM ANDAMENTO</span>
            <strong>{currentDraft.productName}</strong>
            <span>Etapa: {currentDraft.stepLabel}</span>
          </div>
          <button className="secondary" onClick={onContinueDraft} type="button">
            Continuar
          </button>
        </section>
      )}

      <div className="filter-row">
        {filters.map(item => (
          <button
            key={item}
            className={activeFilter === item ? 'filter active' : 'filter'}
            onClick={() => setActiveFilter(item)}
            type="button"
          >
            {item}
          </button>
        ))}
      </div>

      {filteredContents.length ? (
        <div className="contents-grid">
          {filteredContents.map(content => (
            <button
              className="content-card"
              key={content.id}
              onClick={() => setSelectedContentId(content.id)}
              type="button"
            >
              <div className="content-thumb">
                {content.thumbnail
                  ? <img src={content.thumbnail} alt={`Prévia de ${content.productName}`} />
                  : <Video size={28} />}
                <span className="mock-badge">{content.status}</span>
              </div>
              <div className="content-body">
                <strong>{content.productName}</strong>
                <span>{content.type} • v{content.version}</span>
                <small>{new Date(content.createdAt).toLocaleDateString('pt-BR')} • {content.duration}</small>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <section className="panel empty-state">
          <Video size={28} />
          <strong>Nenhum conteúdo salvo ainda</strong>
          <span>Salve um vídeo aprovado para começar a sua biblioteca.</span>
        </section>
      )}

      {selectedContent && (
        <div className="integration-dialog-backdrop" role="presentation">
          <div className="integration-dialog content-dialog" role="dialog" aria-modal="true" aria-label="Detalhes do conteúdo">
            <div className="integration-dialog-head">
              <div>
                <span className="eyebrow">CONTEÚDO</span>
                <h3>{selectedContent.productName}</h3>
                <p>{selectedContent.type} • {selectedContent.status} • versão {selectedContent.version}</p>
              </div>

              <button
                className="icon-button"
                onClick={() => {
                  setSelectedContentId('')
                  setFeedbackOpen(false)
                }}
                type="button"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="content-detail-grid">
              <div className="content-detail-preview">
                {selectedContent.thumbnail && (
                  <img src={selectedContent.thumbnail} alt={`Prévia de ${selectedContent.productName}`} />
                )}
                <div className="video-preview-meta">
                  <div>
                    <strong>Vídeo</strong>
                    <span>{selectedContent.duration} • {selectedContent.video?.aspectRatio || '9:16'}</span>
                  </div>
                  <span className="mock-badge">{selectedContent.video?.previewLabel || 'PRÉVIA'}</span>
                </div>
              </div>

              <div className="content-detail-stack">
                <section className="content-section">
                  <strong>Estratégia</strong>
                  <span>{selectedContent.strategy.hook}</span>
                  <small>{selectedContent.strategy.format} • {selectedContent.strategy.audio} • {selectedContent.strategy.duration}</small>
                </section>

                <section className="content-section">
                  <strong>Texto para publicar</strong>
                  <span>{selectedContent.copy?.hook || 'Copy em preparação'}</span>
                  <small>{selectedContent.copy?.caption || 'Sem copy salva ainda.'}</small>
                  <small>{(selectedContent.copy?.hashtags || []).join(' ')}</small>
                </section>

                <section className="content-section">
                  <strong>Resultados</strong>
                  <div className="content-metrics">
                    <span><BarChart3 size={14} /> {selectedContent.results.views} views</span>
                    <span><Heart size={14} /> {selectedContent.results.likes} likes</span>
                    <span><MessageCircle size={14} /> {selectedContent.results.comments} comentarios</span>
                  </div>
                </section>

                <section className="content-section">
                  <strong>Feedback</strong>
                  <div className="feedback-actions">
                    <button className="secondary" onClick={() => applyFeedback({ liked: true, disliked: false })} type="button">
                      <ThumbsUp size={14} />
                      Gostei
                    </button>
                    <button className="secondary" onClick={() => setFeedbackOpen(current => !current)} type="button">
                      <ThumbsDown size={14} />
                      Não gostei
                    </button>
                  </div>
                  {feedbackOpen && (
                    <div className="feedback-reasons">
                      {feedbackReasons.map(reason => (
                        <button
                          className="filter"
                          key={reason}
                          onClick={() => applyFeedback({
                            liked: false,
                            disliked: true,
                            reason,
                          })}
                          type="button"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                  )}
                  {selectedContent.feedback?.reason && (
                    <small>Feedback salvo: {selectedContent.feedback.reason}</small>
                  )}
                </section>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
