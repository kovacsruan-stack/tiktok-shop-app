import { formatDirections, getVideoStrategy } from './promptLibrary'
import { analyzeProduct } from './productAnalysis'
import { calculateCreativeScore } from './creativeScore'
import { calculateOpportunityScore } from './opportunityScore'
import { createCreativeDNA } from './creativeDNA'
import { evaluateCreativeQualityGate } from './creativeQualityGate'
import { calculateCampaignScore } from './campaignScore'

export const creativeDirectorRules = {
  pov: ['Problema', 'Produto entra em cena', 'Uso em primeira pessoa', 'Resultado + CTA'],
  movimento: ['Hook visual', 'Revelação', 'Movimento + benefício', 'CTA'],
  'uso-real': ['Problema cotidiano', 'Produto em uso', 'Resultado', 'CTA'],
  unboxing: ['Embalagem', 'Revelação', 'Primeiro teste', 'CTA'],
  zoom: ['Detalhe', 'Função', 'Benefício', 'CTA'],
  'cobrir-camera': ['Apresentação', 'Aproximação', 'Mão cobre a câmera'],
}

export function buildCreativeStrategies(product, analysis = analyzeProduct(product)) {
  const creativeScore = calculateCreativeScore(product, analysis)
  const opportunityScore = calculateOpportunityScore(product)
  const base = [
    { id: 'problem-solution', name: 'Problema -> Solucao', hook: `Mostrar ${analysis.problem} antes da solucao.`, angle: 'A dor cotidiana fica clara e o produto resolve em poucos segundos.', recommendedFormat: 'uso-real', estimatedDifficulty: 'low' },
    { id: 'demonstration', name: 'Demonstracao', hook: `Veja ${product.name} funcionando agora.`, angle: 'Priorizar prova visual e resultado observavel.', recommendedFormat: 'movimento', estimatedDifficulty: 'medium' },
    { id: 'curiosity', name: 'Curiosidade / descoberta', hook: 'O detalhe que muda essa tarefa cotidiana.', angle: 'Criar uma descoberta visual com ritmo social-first.', recommendedFormat: 'pov', estimatedDifficulty: 'medium' },
  ]

  return base.map((strategy, index) => ({
    ...strategy,
    audience: analysis.audience,
    visualDirection: index === 1 ? analysis.idealApproach : `${analysis.naturalEnvironment}; produto visivel antes do segundo 2`,
    storyStructure: creativeDirectorRules[strategy.recommendedFormat] || creativeDirectorRules['uso-real'],
    creativeScore: Math.max(0, Math.min(100, creativeScore.score - index * 4)),
    commercialPotential: product.commercial ?? opportunityScore.score,
    strategyFit: opportunityScore.score,
  }))
}

function chooseSceneCount(product, formatId) {
  const complexity = (product?.demo ?? 70) < 65 ? 1 : (product?.aiVideo ?? 70) >= 85 ? 2 : 3
  if (formatId === 'cobrir-camera' || formatId === 'movimento') return Math.min(complexity, 2)
  return complexity
}

export function recommendFormat(product, objective = 'Vender') {
  if ((product?.aiVideo ?? 0) >= 90 && objective === 'Viralizar') {
    return 'pov'
  }

  if ((product?.demo ?? 0) >= 90) {
    return 'uso-real'
  }

  if (product?.category === 'Tecnologia') {
    return 'movimento'
  }

  if (objective === 'Explicar') {
    return 'zoom'
  }

  return 'uso-real'
}

function slugifyObjective(objective) {
  return String(objective || 'vender')
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '')
}

export function buildCreativePlan(product, formatId = 'uso-real', model, options = {}) {
  const objective = options.objective || 'Vender'
  const analysis = options.analysis || analyzeProduct(product, objective)
  const resolvedFormatId = formatId || recommendFormat(product, objective)
  const format = formatDirections[resolvedFormatId] || formatDirections['uso-real']
  const scenes = creativeDirectorRules[resolvedFormatId] || creativeDirectorRules['uso-real']
  const saturation = product.saturation ?? 50
  const opportunity = product.opportunity ?? 50
  const demo = product.demo ?? 70
  const commercial = product.commercial ?? 70
  const sceneCount = chooseSceneCount(product, resolvedFormatId)
  const audio = options.audioMode === 'voice' ? 'speech' : options.audioMode === 'silent' ? 'silent' : (product?.preferredAudio === 'speech' || commercial >= 85 ? 'speech' : 'silent')
  const budget = opportunity >= 90 && demo >= 90 ? 'quality' : opportunity >= 78 ? 'balanced' : 'economy'
  const videoStrategy = getVideoStrategy(audio, sceneCount, budget)
  const sceneStructure = scenes.slice(0, sceneCount)
  const strategies = buildCreativeStrategies(product, analysis, options)
  const selectedStrategy = options.strategy || strategies.find(strategy => strategy.id === options.strategyId) || strategies[0]
  const creativeScore = calculateCreativeScore(product, analysis)
  const duration = videoStrategy.duration
  const rationale = saturation >= 60
    ? 'Priorizar diferenciação visual por causa da maior saturação do mercado.'
    : 'Priorizar clareza, velocidade de leitura e demonstração direta do benefício.'
  const confidence = Math.round((opportunity + (100 - saturation)) / 2)

  return {
    objective,
    objectiveSlug: slugifyObjective(objective),
    analysis,
    strategies,
    selectedStrategy,
    creativeDNA: createCreativeDNA({ product, plan: { ...options, ...selectedStrategy, analysis, formatLabel: format.label, formatId: resolvedFormatId, hook: selectedStrategy.hook, visualApproach: { style: selectedStrategy.visualDirection } } }),
    creativeScore,
    qualityGate: evaluateCreativeQualityGate({ product, analysis, strategy: selectedStrategy, creativeScore }),
      campaignScore: calculateCampaignScore({ product, opportunityScore: product.opportunityScore || calculateOpportunityScore(product), creativeScore, strategy: selectedStrategy }),
    opportunityScore: product.opportunityScore || calculateOpportunityScore(product),
    formatId: resolvedFormatId,
    formatLabel: format.label,
    duration,
    hook: selectedStrategy.hook || (resolvedFormatId === 'pov'
      ? 'Começar em primeira pessoa com o problema já acontecendo'
      : 'Mostrar o problema antes de apresentar a solução'),
    scenes: sceneStructure,
    sceneStructure,
    sceneCount,
    audio,
    speech: audio === 'speech',
    narration: audio === 'speech',
    videoStrategy: {
      ...videoStrategy,
      sceneStructure,
    },
    budget,
    budgetLabel: videoStrategy.budgetLabel,
    framing: `9:16, ${format.framing}`,
    environment: analysis.naturalEnvironment || 'Ambiente cotidiano coerente com a categoria',
    action: format.action,
    cta: 'Ver produto / Saiba mais',
    rationale,
    confidence,
    visualApproach: {
      style: objective === 'Viralizar' ? 'social-first com hook visual forte' : 'UGC natural e limpo',
      lighting: sceneCount > 1 ? 'luz natural suave com constancia entre cenas' : 'luz natural suave',
      camera: resolvedFormatId === 'pov' ? 'smartphone handheld natural' : 'smartphone vertical com movimento orgânico',
      imageIdeal: analysis.idealApproach,
    },
    model,
  }
}
