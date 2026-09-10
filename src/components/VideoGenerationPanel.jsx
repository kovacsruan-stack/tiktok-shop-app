import { useMemo, useState } from 'react'
import {
  Check,
  CirclePlay,
  Clapperboard,
  LoaderCircle,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import {
  buildVideoGenerationInput,
  selectApprovedVideoReference,
  videoUiStatuses,
} from '../data/videoGeneration'
import { getVideoProviderContext } from '../services/videoProvider'

export default function VideoGenerationPanel({
  product,
  model,
  plan,
  concepts,
  generatedImages,
  approvedCreatives,
  strategyApproved,
  storyboardApproved,
  videoState,
  videoError,
  generatedVideo,
  videoVersions = [],
  selectedVideoVersionId,
  onSelectVideoVersion,
  videoApproved,
  onGenerateVideo,
  onEditVideo,
  onRejectVideo,
  onUseVideo,
  copyDraft,
  onImproveCopy,
  onSaveContent,
}) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [editPrompt, setEditPrompt] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const providerContext = getVideoProviderContext()

  const videoInput = useMemo(() => buildVideoGenerationInput({
    product,
    model,
    plan,
    concepts,
    approvedIndexes: approvedCreatives,
    generatedImages,
  }), [approvedCreatives, concepts, generatedImages, model, plan, product])

  const approvedReference = useMemo(() => selectApprovedVideoReference({
    concepts,
    approvedIndexes: approvedCreatives,
    generatedImages,
  }), [approvedCreatives, concepts, generatedImages])

  const canGenerate = Boolean(
    strategyApproved &&
    storyboardApproved &&
    approvedReference?.imageSource &&
    videoInput,
  )
  const hasVersions = videoVersions.length > 0
  const currentVideo = generatedVideo || videoVersions[videoVersions.length - 1] || null
  const currentVideoSource = currentVideo?.videoUrl || (currentVideo?.videoData
    ? `data:${currentVideo.mimeType || 'video/mp4'};base64,${currentVideo.videoData}`
    : '')

  return (
    <section className="panel video-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">VÍDEO</span>
          <h2>Gerar vídeo</h2>
          <p>Depois do storyboard aprovado, a IA prepara um vídeo vertical com base na imagem aprovada.</p>
        </div>
        <Video />
      </div>

      <div className="video-summary">
        <div>
          <strong>Formato pronto para vídeo vertical</strong>
          <span>Vídeo curto • 9:16 • {plan.audio === 'speech' ? 'Com áudio' : 'Sem fala'}</span>
          <span>Modelo padrão: {providerContext.modelLabel}</span>
          <span>{providerContext.mode === 'api' ? 'Geração via endpoint do servidor.' : 'Modo de teste ativo para validar o fluxo sem API real.'}</span>
        </div>
        <span className="mock-badge">
          {currentVideo ? 'PRÉVIA PRONTA' : 'MODO DE TESTE'}
        </span>
      </div>

      {!strategyApproved && (
        <div className="generation-error">
          Aprove a estratégia antes de liberar a etapa de vídeo.
        </div>
      )}

      {strategyApproved && !approvedReference?.imageSource && (
        <div className="generation-error">
          Antes de gerar o vídeo, aprove pelo menos uma imagem.
        </div>
      )}

      {approvedReference?.imageSource && (
        <div className="video-reference-card">
          <img
            src={approvedReference.imageSource}
            alt={`Imagem aprovada para ${product.name}`}
          />
          <div>
            <strong>Imagem aprovada usada como referência</strong>
            <span>{approvedReference.concept.scene}</span>
            <small>{approvedReference.concept.variation} • Produto e personagem preservados a partir do conceito aprovado.</small>
          </div>
        </div>
      )}

      {storyboardApproved && videoInput && (
        <div className="video-storyboard-summary">
          <strong>O que será gerado</strong>
          <div className="video-storyboard-list">
            {videoInput.storyboard.map(scene => (
              <div className="video-storyboard-item" key={scene.order}>
                <span>0{scene.order}</span>
                <div>
                  <strong>{scene.title}</strong>
                  <small>{scene.detail}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!storyboardApproved && (
        <div className="generation-result">
          <Clapperboard size={17} />
          <div>
            <strong>Aprovação do storyboard pendente</strong>
            <span>Revise a estrutura das cenas e aprove o storyboard para liberar o vídeo.</span>
          </div>
        </div>
      )}

      {videoError && <div className="generation-error">{videoError}</div>}

      <div className="video-actions">
        <button
          className="primary"
          onClick={onGenerateVideo}
          disabled={!canGenerate || videoState === videoUiStatuses.generating}
          type="button"
        >
          {videoState === videoUiStatuses.generating
            ? <><LoaderCircle className="spin" size={15} /> Gerando vídeo...</>
            : <><Sparkles size={15} /> Gerar vídeo</>}
        </button>

        <a className="secondary" href="#storyboard-panel">
          Voltar
        </a>
      </div>

      {hasVersions && (
        <div className="video-version-row">
          {videoVersions.map(video => (
            <button
              key={video.id}
              className={selectedVideoVersionId === video.id ? 'filter active' : 'filter'}
              onClick={() => onSelectVideoVersion?.(video.id)}
              type="button"
            >
              Video v{video.version}
            </button>
          ))}
        </div>
      )}

      {currentVideo && (
        <div className="video-preview-shell">
          <button
            className="video-preview-card"
            onClick={() => setPreviewOpen(true)}
            type="button"
          >
            {currentVideoSource ? (
              <video
                src={currentVideoSource}
                muted
                playsInline
                preload="metadata"
              />
            ) : (
              <img
                src={currentVideo.thumbnailUrl}
                alt={`Prévia de vídeo para ${product.name}`}
              />
            )}
            <div className="video-preview-overlay">
              <CirclePlay size={52} />
              <span>{currentVideo.previewLabel}</span>
            </div>
          </button>

          <div className="video-preview-meta">
            <div>
              <strong>Vídeo pronto</strong>
              <span>{currentVideo.durationLabel} • {currentVideo.aspectRatio} • {currentVideo.audio === 'speech' ? 'Com áudio' : 'Sem fala'}</span>
            </div>
            {videoApproved && <span className="mock-badge">USANDO ESTE VÍDEO</span>}
          </div>

          <div className="video-preview-actions">
            <button className="secondary" onClick={() => setPreviewOpen(true)} type="button">
              <CirclePlay size={15} />
              Assistir
            </button>
            <button className="secondary" onClick={onGenerateVideo} type="button">
              <Sparkles size={15} />
              Gerar outra
            </button>
            <button
              className={videoApproved ? 'secondary' : 'primary'}
              onClick={onUseVideo}
              disabled={videoApproved}
              type="button"
            >
              <Check size={15} />
              {videoApproved ? 'Vídeo selecionado' : 'Usar este vídeo'}
            </button>
          </div>

          <div className="video-edit-controls">
            <label htmlFor="video-edit-prompt">O que você quer mudar?</label>
            <div className="video-edit-row">
              <input
                id="video-edit-prompt"
                value={editPrompt}
                onChange={event => setEditPrompt(event.target.value)}
                placeholder="Deixe o movimento da câmera mais rápido."
                maxLength={8000}
              />
              <button className="secondary" onClick={() => onEditVideo?.(editPrompt)} disabled={!editPrompt.trim() || !currentVideo.interactionId} type="button">
                <Sparkles size={15} /> Gerar nova versão
              </button>
            </div>
            <div className="video-reject-row">
              <select value={rejectReason} onChange={event => setRejectReason(event.target.value)} aria-label="Motivo da rejeição">
                <option value="">Motivo da rejeição</option>
                <option value="movimento ruim">Movimento ruim</option>
                <option value="produto pouco evidente">Produto pouco evidente</option>
                <option value="pouco impacto">Pouco impacto</option>
                <option value="não parece anúncio">Não parece anúncio</option>
                <option value="outro">Outro</option>
              </select>
              <button className="secondary" onClick={() => onRejectVideo?.(rejectReason)} disabled={!rejectReason} type="button">
                <X size={15} /> Rejeitar vídeo
              </button>
            </div>
          </div>
        </div>
      )}

      {(copyDraft || currentVideo) && (
        <section className="copy-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">COPY</span>
              <h2>Texto para publicar</h2>
              <p>A IA já deixa uma sugestão pronta para você revisar e salvar junto com o conteúdo.</p>
            </div>
            <Sparkles />
          </div>

          {copyDraft ? (
            <div className="copy-grid">
              <div className="copy-card">
                <strong>Hook</strong>
                <span>{copyDraft.hook}</span>
              </div>
              <div className="copy-card">
                <strong>CTA</strong>
                <span>{copyDraft.cta}</span>
              </div>
              <div className="copy-card copy-card-wide">
                <strong>Legenda</strong>
                <span>{copyDraft.caption}</span>
              </div>
              <div className="copy-card copy-card-wide">
                <strong>Hashtags</strong>
                <span className="copy-hashtags">{copyDraft.hashtags.join(' ')}</span>
              </div>
            </div>
          ) : (
            <div className="generation-result">
              <Sparkles size={17} />
              <div>
                <strong>Copy em preparação</strong>
                <span>Gere a primeira versão do vídeo para receber uma sugestão automática de texto.</span>
              </div>
            </div>
          )}

          <div className="video-preview-actions">
            <button
              className="secondary"
              onClick={onImproveCopy}
              disabled={!currentVideo}
              type="button"
            >
              <Sparkles size={15} />
              Melhorar copy
            </button>
            <button
              className="primary"
              onClick={onSaveContent}
              disabled={!copyDraft || !videoApproved}
              type="button"
            >
              <Check size={15} />
              Salvar em Meus conteúdos
            </button>
          </div>
        </section>
      )}

      {videoApproved && (
        <div className="generation-result">
          <Check size={17} />
          <div>
            <strong>Vídeo aprovado pelo usuário</strong>
            <span>A próxima etapa está preparada para receber integração real de vídeo e resultado final.</span>
          </div>
        </div>
      )}

      {previewOpen && currentVideo && (
        <div
          className="integration-dialog-backdrop"
          role="presentation"
        >
          <div
            className="integration-dialog video-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Prévia do vídeo"
          >
            <div className="integration-dialog-head">
              <div>
                <span className="eyebrow">PRÉVIA DE TESTE</span>
                <h3>{product.name}</h3>
                <p>Esta é uma prévia simulada do fluxo de vídeo. Nenhum MP4 real foi gerado nesta versão.</p>
              </div>

              <button
                className="icon-button"
                onClick={() => setPreviewOpen(false)}
                type="button"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="video-dialog-frame">
              {currentVideoSource ? (
                <video
                  src={currentVideoSource}
                  controls
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img
                  src={currentVideo.thumbnailUrl}
                  alt={`Prévia simulada do vídeo para ${product.name}`}
                />
              )}
            </div>

            <div className="integration-dialog-status">
              <Video size={16} />
              <span>
                Vídeo vertical {currentVideo.aspectRatio} • {currentVideo.durationLabel} • {currentVideo.audio === 'speech' ? 'Com áudio' : 'Sem fala'}.
              </span>
            </div>

            <div className="video-preview-actions">
              <button className="secondary" onClick={() => setPreviewOpen(false)} type="button">
                Voltar
              </button>
              <button
                className={videoApproved ? 'secondary' : 'primary'}
                onClick={onUseVideo}
                disabled={videoApproved}
                type="button"
              >
                <Check size={15} />
                {videoApproved ? 'Vídeo selecionado' : 'Usar este vídeo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
