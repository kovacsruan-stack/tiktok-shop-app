export const CONTENT_PIPELINE_STAGES = Object.freeze([
  { id: 'product', number: 1, label: 'Produto', shortLabel: 'Produto', description: 'Encontrar o produto real e uma imagem confiável.' },
  { id: 'model', number: 2, label: 'Modelo base', shortLabel: 'Modelo', description: 'Preservar a referência visual do modelo escolhido.' },
  { id: 'strategy', number: 3, label: 'Estratégia', shortLabel: 'Estratégia', description: 'Definir conceito, cena e objetivo automaticamente.' },
  { id: 'image', number: 4, label: 'Imagem', shortLabel: 'Imagem', description: 'Gerar e aprovar a imagem antes de continuar.' },
  { id: 'video', number: 5, label: 'Vídeo', shortLabel: 'Vídeo', description: 'Criar vídeo a partir da imagem aprovada.' },
  { id: 'copy', number: 6, label: 'Publicação', shortLabel: 'Copy', description: 'Gerar legenda, CTA, hashtags e textos finais.' },
])

export const CONTENT_PIPELINE_STATUS = Object.freeze({
  pending: 'pending',
  working: 'working',
  approval: 'approval',
  complete: 'complete',
  blocked: 'blocked',
})

export function getPipelineStage(stageId) {
  return CONTENT_PIPELINE_STAGES.find(stage => stage.id === stageId) || CONTENT_PIPELINE_STAGES[0]
}

export function getPipelineIndex(stageId) {
  return Math.max(0, CONTENT_PIPELINE_STAGES.findIndex(stage => stage.id === stageId))
}

export function canAdvancePipeline({ stageId, approved = false, product = null, productImage = '' } = {}) {
  if (stageId === 'product') return Boolean(product && (productImage || product.image || product.images?.[0]))
  if (stageId === 'model' || stageId === 'strategy' || stageId === 'image') return Boolean(approved)
  if (stageId === 'video') return Boolean(approved)
  return true
}

export function buildPipelineSnapshot({ currentStage = 'product', statuses = {}, product = null, productImage = '', model = null, approvedImage = null, video = null, copy = null } = {}) {
  return {
    currentStage,
    stages: CONTENT_PIPELINE_STAGES.map(stage => ({
      ...stage,
      status: statuses[stage.id] || (stage.id === currentStage ? CONTENT_PIPELINE_STATUS.working : CONTENT_PIPELINE_STATUS.pending),
    })),
    product: product ? { id: product.id, name: product.name, image: productImage || product.image || product.images?.[0] || '' } : null,
    model: model ? { id: model.id, name: model.name } : null,
    approvedImage: approvedImage || null,
    video: video || null,
    copy: copy || null,
  }
}

export function getPipelineUserProgress(currentStage = 'product') {
  const index = getPipelineIndex(currentStage)
  return {
    completed: index,
    total: CONTENT_PIPELINE_STAGES.length,
    label: `${Math.min(index + 1, CONTENT_PIPELINE_STAGES.length)} de ${CONTENT_PIPELINE_STAGES.length}`,
    title: index === 0 ? 'Escolha o produto' : index === 1 ? 'Defina o modelo' : index === 2 ? 'A IA prepara a estratégia' : index === 3 ? 'Aprove a imagem' : index === 4 ? 'Crie o vídeo' : 'Finalize para publicar',
  }
}
