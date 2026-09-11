from pathlib import Path

APP = Path('src/AppV04.jsx')
VIDEO = Path('src/components/VideoGenerationPanel.jsx')

app = APP.read_text()
video = VIDEO.read_text()

# Normalize accidental duplicate declarations introduced by repeated automation runs.
lines = app.splitlines()
normalized = []
seen_ai_brain = False
seen_quality_state = False
for line in lines:
    if line.strip() == "import { aiBrain } from './services/aiBrain'":
        if seen_ai_brain:
            continue
        seen_ai_brain = True
    if line.strip() == 'const [qualityChecks, setQualityChecks] = useState({})':
        if seen_quality_state:
            continue
        seen_quality_state = True
    normalized.append(line)
app = '\n'.join(normalized) + ('\n' if app.endswith('\n') else '')

# Ensure the central AI service is imported exactly once.
if "import { aiBrain } from './services/aiBrain'" not in app:
    app = app.replace("import CostCenter from './components/CostCenter'\n", "import CostCenter from './components/CostCenter'\nimport { aiBrain } from './services/aiBrain'\n", 1)

# Ensure the Quality Gate state exists exactly once.
if 'const [qualityChecks, setQualityChecks] = useState({})' not in app:
    app = app.replace("  const [generatedImages, setGeneratedImages] = useState([])\n", "  const [generatedImages, setGeneratedImages] = useState([])\n  const [qualityChecks, setQualityChecks] = useState({})\n", 1)

app = app.replace("    setGeneratedImages([])\n    setGenerationRecords([])\n", "    setGeneratedImages([])\n    setQualityChecks({})\n    setGenerationRecords([])\n")
app = app.replace("      setGeneratedImages(draftSnapshot.generatedImages || [])\n      setGenerationRecords(draftSnapshot.generationRecords || [])\n", "      setGeneratedImages(draftSnapshot.generatedImages || [])\n      setQualityChecks(draftSnapshot.qualityChecks || {})\n      setGenerationRecords(draftSnapshot.generationRecords || [])\n")
app = app.replace("      approvedCreatives,\n      generatedImages,\n      generationRecords,\n", "      approvedCreatives,\n      generatedImages,\n      qualityChecks,\n      generationRecords,\n")
app = app.replace("[activePlan, approvedCreatives, audioMode, contentObjective, copyDraft, copyVersion, creationMode, currentStep, generatedImages, generationRecords, saveDraftSnapshot, selectedFormat, selectedModelId, selectedProduct, selectedVideo, selectedVideoVersionId, storyboardApproved, strategyApproved, videoApproved, videoVersions]", "[activePlan, approvedCreatives, audioMode, contentObjective, copyDraft, copyVersion, creationMode, currentStep, generatedImages, generationRecords, qualityChecks, saveDraftSnapshot, selectedFormat, selectedModelId, selectedProduct, selectedVideo, selectedVideoVersionId, storyboardApproved, strategyApproved, videoApproved, videoVersions]")

needle = "  const handleGenerateVideo = async () => {\n"
quality_block = """  const handleGenerateVideo = async () => {
    if (!selectedProduct || !activePlan) {
      setVideoError('Escolha um produto antes de gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
      return
    }

    const approvedConcepts = activeConcepts.filter(concept => approvedCreatives.includes(concept.index))
    const approvedImages = generatedImages
      .filter(image => approvedConcepts.some(concept => concept.id === image.conceptId))
      .reduce((latest, image) => {
        const current = latest.get(image.conceptId)
        if (!current || (image.version || 1) > (current.version || 1)) latest.set(image.conceptId, image)
        return latest
      }, new Map())

    if (!strategyApproved) {
      setVideoError('Aprove a estratégia antes de gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
      return
    }

    if (!storyboardApproved) {
      setVideoError('Aprove o storyboard antes de gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
      return
    }

    if (!approvedConcepts.length || !approvedImages.size) {
      setVideoError('Antes de gerar o vídeo, aprove pelo menos uma imagem.')
      setVideoState(videoUiStatuses.error)
      return
    }

    setVideoState(videoUiStatuses.generating)
    setVideoError('')
    setVideoApproved(false)

    const qualityResults = {}
    try {
      for (const image of approvedImages.values()) {
        setQualityChecks(current => ({ ...current, [image.id]: { status: 'analyzing', version: image.version || 1 } }))
        const imageSource = image.persistableImageUrl || image.imageData || image.url || image.imageUrl
        if (!imageSource) throw new Error('A imagem aprovada não possui uma fonte válida para o Quality Gate.')
        const result = await aiBrain.quality(imageSource, selectedProduct, selectedModel, activePlan)
        const passed = Boolean(result?.quality?.approved)
        qualityResults[image.id] = { status: passed ? 'approved' : 'rejected', version: image.version || 1, ...result?.quality }
        setQualityChecks(current => ({ ...current, [image.id]: qualityResults[image.id] }))
      }

      const approvedReferenceBeforeVideo = selectApprovedVideoReference({
        concepts: activeConcepts,
        approvedIndexes: approvedCreatives,
        generatedImages,
      })
      const referenceId = approvedReferenceBeforeVideo?.image?.id
      const approvedReferenceQuality = referenceId ? qualityResults[referenceId] : null
      if (!approvedReferenceQuality || approvedReferenceQuality.status !== 'approved') {
        const detail = approvedReferenceQuality?.rationale || approvedReferenceQuality?.issues?.join(', ') || 'a imagem de referência ainda não foi aprovada.'
        throw new Error(`Quality Gate bloqueado: ${detail}`)
      }

      const nextVersion = videoVersions.length + 1
      const videoInput = buildVideoGenerationInput({
        product: selectedProduct,
        plan: activePlan,
        model: selectedModel,
        concepts: activeConcepts,
        approvedIndexes: approvedCreatives,
        generatedImages,
        version: nextVersion,
      })

      if (!videoInput) {
        throw new Error('Não foi possível preparar o prompt do vídeo a partir da imagem aprovada.')
      }

      const video = await generateVideo(videoInput)
      setVideoVersions(current => [...current, video])
      setSelectedVideoVersionId(video.id)
      setCopyVersion(nextVersion)
      setCopyDraft(buildCopy(video, nextVersion))
      setVideoState(videoUiStatuses.generated)
      recordLearningEvent(learningEventTypes.videoGenerated, { productId: selectedProduct.id, strategyId: videoInput.strategyId, assetId: video.id, metadata: { version: video.version, status: video.status } })
    } catch (error) {
      setVideoError(error.message || 'Não foi possível gerar o vídeo.')
      setVideoState(videoUiStatuses.error)
    }
  }
"""
if needle in app:
    start = app.index(needle)
    end_marker = "\n  const handleUseVideo = () => {"
    end = app.index(end_marker, start)
    app = app[:start] + quality_block + app[end:]

app = app.replace("        generatedImages={generatedImages}\n        approvedCreatives={approvedCreatives}", "        generatedImages={generatedImages}\n        qualityChecks={qualityChecks}\n        approvedCreatives={approvedCreatives}")

video = video.replace("export default function VideoGenerationPanel({ product, model, plan, concepts, generatedImages, approvedCreatives, strategyApproved", "export default function VideoGenerationPanel({ product, model, plan, concepts, generatedImages, qualityChecks = {}, approvedCreatives, strategyApproved")
video = video.replace("  const qualityApproved = currentQuality?.status === 'approved'\n  const qualityAnalyzing = currentQuality?.status === 'analyzing'\n  const qualityApproved = currentQuality?.status === 'approved'\n  const qualityAnalyzing = currentQuality?.status === 'analyzing'\n", "  const qualityApproved = currentQuality?.status === 'approved'\n  const qualityAnalyzing = currentQuality?.status === 'analyzing'\n")
video = video.replace("  const canGenerate = Boolean(strategyApproved && storyboardApproved && approvedReference?.imageSource && videoInput)\n", "  const qualityApproved = currentQuality?.status === 'approved'\n  const qualityAnalyzing = currentQuality?.status === 'analyzing'\n  const canGenerate = Boolean(strategyApproved && storyboardApproved && approvedReference?.imageSource && videoInput && qualityApproved)\n")
video = video.replace("    {storyboardApproved && videoInput && <div className=\"video-storyboard-summary\">", "    {approvedReference?.imageSource && <div className=\"generation-result\"><Check size={17} /><div><strong>{qualityAnalyzing ? 'Quality Gate em análise' : qualityApproved ? 'Aprovado para vídeo' : currentQuality?.status === 'rejected' ? 'Imagem reprovada pelo Quality Gate' : 'Quality Gate pendente'}</strong><span>{qualityAnalyzing ? 'A IA está verificando fidelidade do produto, identidade e composição antes de liberar a geração.' : qualityApproved ? `Score visual ${currentQuality.score ?? '—'}/100. A imagem atual foi aprovada para a etapa de vídeo.` : currentQuality?.status === 'rejected' ? (currentQuality.rationale || currentQuality.issues?.join(' • ') || 'Escolha ou gere outra versão da imagem.') : 'A imagem de referência precisa passar pelo Quality Gate antes da geração do vídeo.'}</span></div></div>}\n\n    {storyboardApproved && videoInput && <div className=\"video-storyboard-summary\">")

APP.write_text(app)
VIDEO.write_text(video)
