import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Eye, LoaderCircle, Sparkles, X } from 'lucide-react'
import { createVisualConceptSet } from '../data/visualConcepts'
import {
  buildGenerationSummary,
  createGenerationRecord,
  generationRecordStatuses,
  generationStatuses,
  updateGenerationRecordsStatus,
} from '../data/imageGeneration'
import {
  generateImages,
  getImageProviderContext,
  getImageProviderMode,
} from '../services/imageProvider'

export default function VisualConceptsPanel({
  product,
  model,
  plan,
  generatedImages,
  setGeneratedImages,
  generationRecords,
  setGenerationRecords,
  strategyApproved,
  onResetStrategy,
  onConceptApprovalChange,
  approvedCreatives,
  setApprovedCreatives,
}) {
  const [selected, setSelected] = useState(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [generationStatus, setGenerationStatus] = useState(generationStatuses.idle)
  const objectUrlsRef = useRef(new Set())

  useEffect(() => () => {
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
  }, [])

  const materializeGeneratedImage = image => {
    if (!image?.b64Json || image.url || image.imageUrl) return image

    try {
      const binary = atob(image.b64Json)
      const bytes = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index)
      }
      const objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
      objectUrlsRef.current.add(objectUrl)
      return {
        ...image,
        imageData: '',
        b64Json: null,
        imageUrl: objectUrl,
        url: objectUrl,
      }
    } catch {
      return image
    }
  }
  const objectUrlsRef = useRef(new Set())

  useEffect(() => () => {
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
  }, [])

  const materializeGeneratedImage = image => {
    if (!image?.b64Json || image.url || image.imageUrl) return image

    try {
      const binary = atob(image.b64Json)
      const bytes = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index)
      }
      const objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
      objectUrlsRef.current.add(objectUrl)
      return {
        ...image,
        imageData: '',
        b64Json: null,
        imageUrl: objectUrl,
        url: objectUrl,
      }
    } catch {
      return image
    }
  }
  const objectUrlsRef = useRef(new Set())

  useEffect(() => () => {
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
  }, [])

  const materializeGeneratedImage = image => {
    if (!image?.b64Json || image.url || image.imageUrl) return image

    try {
      const binary = atob(image.b64Json)
      const bytes = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index)
      }
      const objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
      objectUrlsRef.current.add(objectUrl)
      return {
        ...image,
        imageData: '',
        b64Json: null,
        imageUrl: objectUrl,
        url: objectUrl,
      }
    } catch {
      return image
    }
  }
  const objectUrlsRef = useRef(new Set())

  useEffect(() => () => {
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
  }, [])

  const materializeGeneratedImage = image => {
    if (!image?.b64Json || image.url || image.imageUrl) return image

    try {
      const binary = atob(image.b64Json)
      const bytes = new Uint8Array(binary.length)
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index)
      }
      const objectUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
      objectUrlsRef.current.add(objectUrl)
      return {
        ...image,
        imageData: '',
        b64Json: null,
        imageUrl: objectUrl,
        url: objectUrl,
      }
    } catch {
      return image
    }
  }

  const concepts = useMemo(
    () => createVisualConceptSet(product, model, plan.formatId),
    [model, plan.formatId, product],
  )
  const approved = approvedCreatives || []
  const generationSummary = useMemo(() => buildGenerationSummary(concepts), [concepts])
  const providerMode = getImageProviderMode()
  const providerContext = getImageProviderContext()
  const workspaceId = product?.workspaceId || model?.workspaceId || 'workspace-achados-1min'

  const getGeneratedImage = conceptId => generatedImages
    .filter(image => image.conceptId === conceptId)
    .sort((a, b) => (b.version || 1) - (a.version || 1))[0]

  const getImageVersionCount = conceptId => generatedImages.filter(image => image.conceptId === conceptId).length

  const getGeneratedSource = generated => generated?.url || generated?.imageUrl || ''

  const fallbackImages = generatedImages.filter(image => image.generationSource === 'mock-fallback')

  const copyText = async text => {
    if (!text) return
    try {
      await navigator.clipboard?.writeText(text)
      setError('')
      setGenerationStatus(generationStatuses.generated)
    } catch {
      setError('Não foi possível copiar automaticamente. Selecione o texto e copie manualmente.')
      setGenerationStatus(generationStatuses.error)
    }
  }

  const saveImage = async (generated, concept) => {
    const source = getGeneratedSource(generated)
    if (!source) return
    const filename = `achados-${product.id}-${concept.id}-v${generated.version || 1}.png`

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

  const toggleApproval = index => {
    if (!strategyApproved) {
      setError('Aprove a estratégia antes de aprovar conceitos.')
      setGenerationStatus(generationStatuses.error)
      return
    }
    const concept = concepts.find(item => item.index === index)
    const generated = concept ? getGeneratedImage(concept.id) : null
    if (!generated || (!generated.url && !generated.b64Json)) {
      setError('Gere a imagem deste conceito antes de aprová-lo.')
      setGenerationStatus(generationStatuses.error)
      return
    }
    setError('')
    setGenerationStatus(generationStatuses.generated)
    onConceptApprovalChange?.()
    setGenerationRecords(current => updateGenerationRecordsStatus(
      current,
      [{ creativeId: concept.id, version: generated?.version || 1 }],
      approvedCreatives.includes(index) ? generationRecordStatuses.rejected : generationRecordStatuses.approved,
    ))
    setApprovedCreatives(current => current.includes(index)
      ? current.filter(item => item !== index)
      : [...current, index])
  }

  const reset = () => {
    setApprovedCreatives([])
    setGeneratedImages([])
    objectUrlsRef.current.forEach(url => URL.revokeObjectURL(url))
    objectUrlsRef.current.clear()
    setGenerationRecords([])
    setSelected(null)
    setError('')
    setGenerationStatus(generationStatuses.idle)
    onResetStrategy()
  }

  const handleGenerate = async () => {
    if (!strategyApproved || isGenerating) {
      setError('Aprove a estratégia antes de gerar as imagens.')
      setGenerationStatus(generationStatuses.error)
      return
    }
    if (!concepts.length) {
      setError('Nenhum conceito disponível para gerar.')
      setGenerationStatus(generationStatuses.error)
      return
    }
    setIsGenerating(true)
    setError('')
    setGenerationStatus(generationStatuses.generating)
    const conceptsWithVersions = concepts.map(concept => ({ ...concept, version: getImageVersionCount(concept.id) + 1 }))
    setGenerationRecords(current => [
      ...current,
      ...conceptsWithVersions.map(concept => createGenerationRecord({
        workspaceId,
        providerId: providerContext.providerId,
        model: providerContext.model,
        productId: product.id,
        creativeId: concept.id,
        strategyId: `${product.id}-${plan.formatId}-${plan.objectiveSlug}`,
        prompt: concept.promptVersion?.renderedPrompt || concept.prompt,
        status: generationRecordStatuses.generating,
        version: concept.version,
      })),
    ])
    try {
      const images = await generateImages(conceptsWithVersions)
      setGeneratedImages(current => [...current, ...images.map(materializeGeneratedImage)])
      setGenerationRecords(current => updateGenerationRecordsStatus(
        current,
        conceptsWithVersions.map(concept => ({ creativeId: concept.id, version: concept.version })),
        generationRecordStatuses.generated,
      ))
      setGenerationStatus(generationStatuses.generated)
    } catch (generationError) {
      setError(generationError.message || 'Não foi possível gerar as imagens.')
      setGenerationRecords(current => updateGenerationRecordsStatus(
        current,
        conceptsWithVersions.map(concept => ({ creativeId: concept.id, version: concept.version })),
        generationRecordStatuses.error,
      ))
      setGenerationStatus(generationStatuses.error)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleGenerateAnotherVersion = async concept => {
    if (!strategyApproved || isGenerating) {
      setError('Aprove a estratégia antes de gerar outra versão.')
      setGenerationStatus(generationStatuses.error)
      return
    }
    const nextVersion = getImageVersionCount(concept.id) + 1
    setIsGenerating(true)
    setError('')
    setGenerationStatus(generationStatuses.generating)
    setGenerationRecords(current => [
      ...current,
      createGenerationRecord({
        workspaceId,
        providerId: providerContext.providerId,
        model: providerContext.model,
        productId: product.id,
        creativeId: concept.id,
        approvedImageId: getGeneratedImage(concept.id)?.id || '',
        strategyId: `${product.id}-${plan.formatId}-${plan.objectiveSlug}`,
        prompt: concept.promptVersion?.renderedPrompt || concept.prompt,
        status: generationRecordStatuses.generating,
        version: nextVersion,
      }),
    ])
    try {
      const [image] = await generateImages([{ ...concept, version: nextVersion }])
      setGeneratedImages(current => [...current, materializeGeneratedImage(image)])
      setGenerationRecords(current => updateGenerationRecordsStatus(
        current,
        [{ creativeId: concept.id, version: nextVersion }],
        generationRecordStatuses.generated,
      ))
      setGenerationStatus(generationStatuses.generated)
    } catch (generationError) {
      setError(generationError.message || 'Não foi possível gerar outra versão da imagem.')
      setGenerationRecords(current => updateGenerationRecordsStatus(
        current,
        [{ creativeId: concept.id, version: nextVersion }],
        generationRecordStatuses.error,
      ))
      setGenerationStatus(generationStatuses.error)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <section className="panel visual-concepts-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">CONCEITOS VISUAIS</span>
          <h2>Revise os conceitos aprovados pela estratégia</h2>
        </div>
        <Sparkles />
      </div>
      <div className="visual-concepts-toolbar">
        <div>
          <strong>Estratégia aprovada para {plan.formatLabel}</strong>
          <span>{plan.videoStrategy.audioLabel} • {plan.sceneCount} cena(s) • {plan.budgetLabel} • {plan.duration}</span>
          <span>{providerMode === 'api' ? 'Provider OpenAI ativo via endpoint do servidor.' : 'Provider mock ativo para demonstração local.'}</span>
          <span>Workspace: {workspaceId} • Provider: {providerContext.providerId} • Model: {providerContext.model}</span>
        </div>
        <div className="visual-concepts-actions">
          <button className="secondary" onClick={reset} type="button"><Sparkles size={15} /> Nova estratégia</button>
          <button className="primary" onClick={handleGenerate} disabled={isGenerating || !strategyApproved} type="button">
            {isGenerating ? <><LoaderCircle className="spin" size={15} /> Gerando imagens...</> : <><Sparkles size={15} /> Gerar imagens</>}
          </button>
        </div>
      </div>
      {generationStatus === generationStatuses.idle && (
        <div className="generation-result"><Eye size={17} /><div><strong>{generationSummary.total} conceito(s) prontos para geração</strong><span>Gere as imagens primeiro. A aprovação individual só fica liberada depois que cada imagem existir de fato.</span></div></div>
      )}
      {fallbackImages.length > 0 && (
        <div className="generation-result"><Sparkles size={17} /><div><strong>{fallbackImages.length} imagem(ns) estão em mock de segurança</strong><span>A geração real será tentada primeiro. Se o provider falhar, o conceito recebe um mock contextual para o fluxo continuar sem ficar vazio.</span></div></div>
      )}
      {error && <div className="generation-error">{error}</div>}
      <div className="visual-concepts-grid">
        {concepts.map(concept => {
          const isApproved = approved.includes(concept.index)
          const generated = getGeneratedImage(concept.id)
          const generatedSource = getGeneratedSource(generated)
          const canApprove = strategyApproved && Boolean(generatedSource)
          const versionCount = getImageVersionCount(concept.id)
          return (
            <article className={`visual-concept-card ${isApproved ? 'approved' : ''}`} key={concept.id}>
              <button className="visual-concept-preview" onClick={() => setSelected(concept)} type="button">
                {generatedSource ? <img src={generatedSource} alt={`Conceito ${concept.index + 1} para ${product.name}`} /> : <div className="visual-concept-placeholder"><Eye size={30} /><span>{generated ? 'Imagem gerada' : `Prévia ${concept.index + 1}`}</span><small>9:16 • {concept.variation}</small></div>}
              </button>
              <div className="visual-concept-body">
                <div className="visual-concept-topline"><span className="pill">0{concept.index + 1}</span><strong>{concept.variation}</strong><b>{concept.score}%</b></div>
                <h3>{concept.scene}</h3>
                <p>{concept.framing}</p>
                {generated?.generationSource === 'mock-fallback' && <small className="concept-version-note">⚠️ Mock de segurança • {generated.fallbackReason}</small>}
                {generated?.generationSource === 'provider' && <small className="concept-version-note">✓ Imagem gerada pelo provider</small>}
                {versionCount > 0 && <small className="concept-version-note">Versões geradas: {versionCount} • atual v{generated?.version || 1}</small>}
                <button className={isApproved ? 'primary full' : 'secondary full'} onClick={() => toggleApproval(concept.index)} disabled={!canApprove} type="button">
                  {isApproved ? <><Check size={15} /> Aprovado</> : generatedSource ? 'Aprovar conceito' : 'Gere a imagem primeiro'}
                </button>
                {generatedSource && (
                  <div className="concept-export-actions">
                    <button className="secondary" onClick={() => copyText(concept.promptVersion?.renderedPrompt || concept.prompt)} type="button"><Copy size={15} /> Copiar prompt</button>
                    <button className="secondary" onClick={() => saveImage(generated, concept)} type="button"><Download size={15} /> Salvar imagem</button>
                  </div>
                )}
                {generatedSource && <button className="secondary full concept-variant-button" onClick={() => handleGenerateAnotherVersion(concept)} disabled={isGenerating} type="button"><Sparkles size={15} /> Gerar outra versão</button>}
              </div>
            </article>
          )
        })}
      </div>
      {generatedImages.length > 0 && (
        <div className="generation-result"><Check size={17} /><div><strong>{generatedImages.length} imagem(ns) processada(s)</strong><span>As imagens ficam disponíveis para aprovação, cópia do prompt e salvamento local antes de seguirem para o storyboard.</span></div></div>
      )}
      {generationRecords.length > 0 && (
        <div className="generation-result"><Copy size={17} /><div><strong>{generationRecords.length} registro(s) de geração prontos para o domínio</strong><span>Cada imagem gerada já está vinculada a workspace, provider, produto, criativo e prompt renderizado.</span></div></div>
      )}
      {selected && (
        <div className="prompt-drawer" role="dialog" aria-modal="true" aria-label="Detalhes do conceito">
          <div className="prompt-drawer-head">
            <div><span className="eyebrow">PROMPT VISUAL</span><h3>{selected.scene}</h3></div>
            <button className="icon-button" onClick={() => setSelected(null)} type="button" aria-label="Fechar"><X size={18} /></button>
          </div>
          <p>{selected.promptVersion?.renderedPrompt || selected.prompt}</p>
          <div className="video-preview-actions">
            <button className="secondary" onClick={() => copyText(selected.promptVersion?.renderedPrompt || selected.prompt)} type="button"><Copy size={15} /> Copiar prompt</button>
            {(() => {
              const generated = getGeneratedImage(selected.id)
              return generated && getGeneratedSource(generated) ? <button className="secondary" onClick={() => saveImage(generated, selected)} type="button"><Download size={15} /> Salvar imagem</button> : null
            })()}
          </div>
        </div>
      )}
    </section>
  )
}
