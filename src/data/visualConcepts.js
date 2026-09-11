import { buildCreativePlan } from './creativeDirector'
import { buildVisualConcepts } from './promptLibrary'
import { createPromptVersion } from './promptVersioning'

function calculateConceptScore(product, plan, index) {
  const opportunity = product?.opportunity ?? 50
  const aiVideo = product?.aiVideo ?? 50
  const demo = product?.demo ?? 50
  const confidence = plan?.confidence ?? 50
  const decay = index * 4

  return Math.max(
    68,
    Math.min(
      98,
      Math.round((opportunity + aiVideo + demo + confidence) / 4) - decay,
    ),
  )
}

export function createVisualConceptSet(
  product,
  model,
  formatId = 'uso-real',
) {
  const plan = buildCreativePlan(product, formatId, model)
  const concepts = buildVisualConcepts({
    product,
    model,
    formatId,
    scenes: plan.sceneStructure,
  })

  return concepts.map((concept, index) => ({
    ...concept,
    productId: product?.id || '',
    productName: product?.name || 'Produto selecionado',
    category: product?.category || 'Produto',
    productImage: product?.image || product?.images?.[0]?.src || product?.images?.[0]?.url || product?.sourceMetadata?.imageUrl || null,
    modelReferences: (model?.references || []).map(reference => typeof reference === 'string' ? null : (reference?.src || reference?.url || reference?.imageUrl || null)).filter(Boolean).slice(0, 3),
    formatId,
    score: calculateConceptScore(product, plan, index),
    action: plan.action,
    cta: plan.cta,
    audio: plan.audio,
    budget: plan.budget,
    promptVersion: createPromptVersion({
      templateId: 'visual-concept-image',
      version: 1,
      variables: {
        workspaceId: product?.workspaceId || model?.workspaceId || '',
        productId: product?.id || '',
        modelId: model?.id || '',
        formatId,
        scene: concept.scene,
        variation: concept.variation,
      },
      renderedPrompt: concept.prompt,
      provider: 'openai',
    }),
  }))
}
