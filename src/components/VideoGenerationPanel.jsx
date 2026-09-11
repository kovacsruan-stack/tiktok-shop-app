import { useMemo, useState } from 'react'
import { Check, CirclePlay, Clapperboard, Copy, Download, LoaderCircle, Sparkles, Video, X } from 'lucide-react'
import { buildVideoGenerationInput, selectApprovedVideoReference, videoUiStatuses } from '../data/videoGeneration'
import { getVideoProviderContext } from '../services/videoProvider'

export default function VideoGenerationPanel({ product, model, plan, concepts, generatedImages, qualityChecks = {}, approvedCreatives, strategyApproved, storyboardApproved, videoState, videoError, generatedVideo, videoVersions = [], selectedVideoVersionId, onSelectVideoVersion, videoApproved, onGenerateVideo, onEditVideo, onRejectVideo, onUseVideo, copyDraft, onImproveCopy, onSaveContent }) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [editPrompt, setEditPrompt] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [promptCopied, setPromptCopied] = useState(false)
  const providerContext = getVideoProviderContext()

  const videoInput = useMemo(() => buildVideoGenerationInput({ product, model, plan, concepts, approvedIndexes: approvedCreatives, generatedImages }), [approvedCreatives, concepts, generatedImages, model, plan, product])
  const approvedReference = useMemo(() => selectApprovedVideoReference({ concepts, approvedIndexes: approvedCreatives, generatedImages }), [approvedCreatives, concepts, generatedImages])
  const currentQuality = approvedReference?.image?.id ? qualityChecks[approvedReference.image.id] : null
  const qualityApproved = currentQuality?.status === 'approved'
  const qualityAnalyzing = currentQuality?.status === 'analyzing'
  const canGenerate = Boolean(strategyApproved && storyboardApproved && approvedReference?.imageSource && videoInput && qualityApproved)
  const currentVideo = generatedVideo || videoVersions[videoVersions.length - 1] || null
  const currentVideoSource = currentVideo?.videoUrl || (currentVideo?.videoData ? `data:${currentVideo.mimeType || 'video/mp4'};base64,${currentVideo.videoData}` : '')
  const videoPrompt = videoInput?.promptVersion?.renderedPrompt || videoInput?.prompt || currentVideo?.prompt || ''

  const copyVideoPrompt = async () => {
    if (!videoPrompt) return
    try {
      await navigator.clipboard.writeText(videoPrompt)
      setPromptCopied(true)
      window.setTimeout(() => setPromptCopied(false), 2200)
    } catch {
      setPromptCopied(false)
    }
  }

  const saveReferenceImage = async () => {
    const source = approvedReference?.imageSource
    if (!source) return
    const filename = `achados-${product.id}-referencia-video.png`
    try {
      if (source.startsWith('data:')) {
        const anchor = document.createElement('a')
        anchor.href = source
        anchor.download = filename
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()
        return
      }
      const response = await fetch(source)
      if (!response.ok) throw new Error('download_failed')
      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = objectUrl
      anchor.download = filename
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(objectUrl)
    } catch {
      window.open(source, '_blank', 'noopener,noreferrer')
    }
  }

  return <section className="panel video-panel">
    <div className="panel-heading"><div><span className="eyebrow">VÍDEO</span><h2>Gerar vídeo</h2><p>Depois do storyboard aprovado, a IA prepara um vídeo vertical com base na imagem aprovada.</p></div><Video /></div>

    <div className="video-summary"><div><strong>Formato pronto para vídeo vertical</strong><span>Vídeo curto • 9:16 • {plan.audio === 'speech' ? 'Com áudio' : 'Sem fala'}</span><span>Modelo padrão: {providerContext.modelLabel}</span><span>{providerContext.mode === 'api' ? 'Geração via endpoint do servidor.' : 'Modo de teste ativo para validar o fluxo sem API real.'}</span></div><span className="mock-badge">{currentVideo ? 'PRÉVIA PRONTA' : 'MODO DE TESTE'}</span></div>

    {!strategyApproved && <div className="generation-error">Aprove a estratégia antes de liberar a etapa de vídeo.</div>}
    {strategyApproved && !approvedReference?.imageSource && <div className="generation-error">Antes de gerar o vídeo, aprove pelo menos uma imagem.</div>}

    {approvedReference?.imageSource && <div className="video-reference-card"><img src={approvedReference.imageSource} alt={`Imagem aprovada para ${product.name}`} /><div><strong>Imagem aprovada usada como referência</strong><span>{approvedReference.concept.scene}</span><small>{approvedReference.concept.variation} • Produto e personagem preservados a partir do conceito aprovado.</small></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'Ao clicar em Gerar vídeo, a imagem aprovada será analisada antes de qualquer chamada ao provider de vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {approvedReference?.imageSource && <div className="generation-result"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}

    {storyboardApproved && videoInput && <div className="video-storyboard-summary"><strong>O que será gerado</strong><div className="video-storyboard-list">{videoInput.storyboard.map(scene => <div className="video-storyboard-item" key={scene.order}><span>0{scene.order}</span><div><strong>{scene.title}</strong><small>{scene.detail}</small></div></div>)}</div></div>}

    {videoInput && <div className="video-prompt-export"><div className="panel-heading"><div><span className="eyebrow">PROMPT DE VÍDEO</span><h3>Leve esta criação para outro gerador</h3><p>O prompt completo fica disponível para copiar e usar com a imagem aprovada como referência enquanto a API de vídeo estiver sem créditos.</p></div><Sparkles size={20} /></div><textarea value={videoPrompt} readOnly rows={10} aria-label="Prompt completo de vídeo" /><div className="video-preview-actions"><button className="primary" onClick={copyVideoPrompt} type="button"><Copy size={15} />{promptCopied ? 'Prompt copiado!' : 'Copiar prompt de vídeo'}</button>{approvedReference?.imageSource && <button className="secondary" onClick={saveReferenceImage} type="button"><Download size={15} />Salvar imagem de referência</button>}</div><small>Este é o direcionamento estruturado usado pela etapa de vídeo do Achados em 1 Min.</small></div>}

    {!storyboardApproved && <div className="generation-result"><Clapperboard size={17} /><div><strong>Aprovação do storyboard pendente</strong><span>Revise a estrutura das cenas e aprove o storyboard para liberar o vídeo.</span></div></div>}
    {videoError && <div className="generation-error">{videoError}</div>}

    <div className="video-actions"><button className="primary" onClick={onGenerateVideo} disabled={!canGenerate || videoState === videoUiStatuses.generating} type="button">{videoState === videoUiStatuses.generating ? <><LoaderCircle className="spin" size={15} /> Gerando vídeo...</> : <><Sparkles size={15} /> Gerar vídeo</>}</button><a className="secondary" href="#storyboard-panel">Voltar</a></div>

    {videoVersions.length > 0 && <div className="video-version-row">{videoVersions.map(video => <button key={video.id} className={selectedVideoVersionId === video.id ? 'filter active' : 'filter'} onClick={() => onSelectVideoVersion?.(video.id)} type="button">Vídeo v{video.version}</button>)}</div>}

    {currentVideo && <div className="video-preview-shell"><button className="video-preview-card" onClick={() => setPreviewOpen(true)} type="button">{currentVideoSource ? <video src={currentVideoSource} muted playsInline preload="metadata" /> : <img src={currentVideo.thumbnailUrl} alt={`Prévia de vídeo para ${product.name}`} />}<div className="video-preview-overlay"><CirclePlay size={52} /><span>{currentVideo.previewLabel}</span></div></button><div className="video-preview-meta"><div><strong>Vídeo pronto</strong><span>{currentVideo.durationLabel} • {currentVideo.aspectRatio} • {currentVideo.audio === 'speech' ? 'Com áudio' : 'Sem fala'}</span></div>{videoApproved && <span className="mock-badge">USANDO ESTE VÍDEO</span>}</div><div className="video-preview-actions"><button className="secondary" onClick={() => setPreviewOpen(true)} type="button"><CirclePlay size={15} />Assistir</button><button className="secondary" onClick={onGenerateVideo} type="button"><Sparkles size={15} />Gerar outra</button><button className={videoApproved ? 'secondary' : 'primary'} onClick={onUseVideo} disabled={videoApproved} type="button"><Check size={15} />{videoApproved ? 'Vídeo selecionado' : 'Usar este vídeo'}</button></div><div className="video-edit-controls"><label htmlFor="video-edit-prompt">O que você quer mudar?</label><div className="video-edit-row"><input id="video-edit-prompt" value={editPrompt} onChange={event => setEditPrompt(event.target.value)} placeholder="Deixe o movimento da câmera mais rápido." maxLength={8000} /><button className="secondary" onClick={() => onEditVideo?.(editPrompt)} disabled={!editPrompt.trim() || !currentVideo.interactionId} type="button"><Sparkles size={15} />Gerar nova versão</button></div><div className="video-reject-row"><select value={rejectReason} onChange={event => setRejectReason(event.target.value)} aria-label="Motivo da rejeição"><option value="">Motivo da rejeição</option><option value="movimento ruim">Movimento ruim</option><option value="produto pouco evidente">Produto pouco evidente</option><option value="pouco impacto">Pouco impacto</option><option value="não parece anúncio">Não parece anúncio</option><option value="outro">Outro</option></select><button className="secondary" onClick={() => onRejectVideo?.(rejectReason)} disabled={!rejectReason} type="button"><X size={15} />Rejeitar vídeo</button></div></div></div>}

    {(copyDraft || currentVideo) && <section className="copy-panel"><div className="panel-heading"><div><span className="eyebrow">COPY</span><h2>Texto para publicar</h2><p>A IA deixa uma sugestão pronta para você revisar.</p></div><Sparkles /></div>{copyDraft ? <div className="copy-grid"><div className="copy-card"><strong>Hook</strong><span>{copyDraft.hook}</span></div><div className="copy-card"><strong>CTA</strong><span>{copyDraft.cta}</span></div><div className="copy-card copy-card-wide"><strong>Legenda</strong><span>{copyDraft.caption}</span></div><div className="copy-card copy-card-wide"><strong>Hashtags</strong><span className="copy-hashtags">{copyDraft.hashtags.join(' ')}</span></div></div> : <div className="generation-result"><Sparkles size={17} /><div><strong>Copy em preparação</strong><span>Gere a primeira versão do vídeo para receber uma sugestão automática.</span></div></div>}<div className="video-preview-actions"><button className="secondary" onClick={onImproveCopy} disabled={!currentVideo} type="button"><Sparkles size={15} />Melhorar copy</button><button className="primary" onClick={onSaveContent} disabled={!copyDraft || !videoApproved} type="button"><Check size={15} />Salvar em Meus conteúdos</button></div></section>}

    {videoApproved && <div className="generation-result"><Check size={17} /><div><strong>Vídeo aprovado pelo usuário</strong><span>A próxima etapa está preparada para receber integração real de vídeo e resultado final.</span></div></div>}

    {previewOpen && currentVideo && <div className="integration-dialog-backdrop" role="presentation"><div className="integration-dialog video-dialog" role="dialog" aria-modal="true" aria-label="Prévia do vídeo"><div className="integration-dialog-head"><div><span className="eyebrow">PRÉVIA</span><h3>{product.name}</h3><p>Prévia do vídeo selecionado.</p></div><button className="icon-button" onClick={() => setPreviewOpen(false)} type="button" aria-label="Fechar"><X size={18} /></button></div><div className="video-dialog-frame">{currentVideoSource ? <video src={currentVideoSource} controls playsInline preload="metadata" /> : <img src={currentVideo.thumbnailUrl} alt={`Prévia do vídeo para ${product.name}`} />}</div><div className="integration-dialog-status"><Video size={16} /><span>Vídeo vertical {currentVideo.aspectRatio} • {currentVideo.durationLabel} • {currentVideo.audio === 'speech' ? 'Com áudio' : 'Sem fala'}.</span></div><div className="video-preview-actions"><button className="secondary" onClick={() => setPreviewOpen(false)} type="button">Voltar</button><button className={videoApproved ? 'secondary' : 'primary'} onClick={onUseVideo} disabled={videoApproved} type="button"><Check size={15} />{videoApproved ? 'Vídeo selecionado' : 'Usar este vídeo'}</button></div></div></div>}
  </section>
}
