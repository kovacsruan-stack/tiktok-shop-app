import { buildCreativePlan } from './creativeDirector'
import { buildVisualConcepts } from './promptLibrary'

export function createVisualConceptSet(product, model, formatId = 'uso-real') {
  const plan = buildCreativePlan(product, formatId)
  const concepts = buildVisualConcepts({
    product,
    model,
    formatId,
    scenes: plan.scenes,
  })

  return concepts.map((concept, index) => ({
    ...concept,
    index,
    score: Math.max(72, Math.min(98, Math.round((product?.aiVideo ?? 70) * 0.6 + (product?.demo ?? 70) * 0.4 - index * 2))),
    approvalLabel: 'Aguardando aprovação',
  }))
}
