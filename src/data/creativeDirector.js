import { buildVisualConcepts } from './promptLibrary'

export const creativeDirectorRules = {
  pov: ['Problema', 'Produto entra em cena', 'Uso em primeira pessoa', 'Resultado + CTA'],
  movimento: ['Hook visual', 'Revelação', 'Movimento + benefício', 'CTA'],
  'uso-real': ['Problema cotidiano', 'Produto em uso', 'Resultado', 'CTA'],
  unboxing: ['Embalagem', 'Revelação', 'Primeiro teste', 'CTA'],
  zoom: ['Detalhe', 'Função', 'Benefício', 'CTA'],
}

export function buildCreativePlan(product, formatId = 'uso-real', model) {
  const scenes = creativeDirectorRules[formatId] || creativeDirectorRules['uso-real']
  const saturation = product.saturation ?? 50
  const opportunity = product.opportunity ?? 50
  const visualConcepts = buildVisualConcepts({
    product,
    model,
    formatId,
    scenes,
  })

  return {
    formatId,
    duration: opportunity >= 85 ? '15–20s' : '20–30s',
    hook: formatId === 'pov' ? 'Começar em primeira pessoa com o problema já acontecendo' : 'Mostrar o problema antes de apresentar a solução',
    scenes,
    visualConcepts,
    speech: false,
    narration: true,
    framing: '9:16, produto visível cedo',
    environment: 'Ambiente cotidiano coerente com a categoria',
    action: 'Demonstrar uma ação simples que evidencie o benefício',
    cta: 'Ver produto / Saiba mais',
    rationale: saturation >= 60 ? 'Priorizar diferenciação visual por causa da maior saturação.' : 'Priorizar clareza e velocidade na demonstração.',
    confidence: Math.round((opportunity + (100 - saturation)) / 2),
  }
}
