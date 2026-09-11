export const projectStatuses = {
  draft: 'draft',
  strategy: 'strategy',
  creative: 'creative',
  storyboard: 'storyboard',
  video: 'video',
  ready: 'ready',
  published: 'published',
  archived: 'archived',
}

export const projectStages = [
  'product',
  'strategy',
  'creative',
  'storyboard',
  'video',
  'content',
  'results',
]

function safeId(value, fallback = 'item') {
  return String(value || fallback).trim() || fallback
}

export function createContentProject({
  workspaceId,
  product,
  model = null,
  plan = null,
  analysis = null,
  concept = null,
  image = null,
  storyboard = [],
  video = null,
  copy = null,
  campaign = null,
  results = {},
}) {
  const createdAt = new Date().toISOString()
  const productId = safeId(product?.id)
  const projectId = `project-${productId}-${Date.now()}`

  return {
    id: projectId,
    workspaceId: workspaceId || '',
    status: video ? projectStatuses.ready : plan ? projectStatuses.strategy : projectStatuses.draft,
    currentStage: video ? 'content' : plan ? 'strategy' : 'product',
    createdAt,
    updatedAt: createdAt,
    product: {
      id: productId,
      name: product?.name || '',
      source: product?.source || '',
      url: product?.url || '',
      category: product?.category || '',
      image: product?.image || '',
      opportunityScore: product?.opportunityScore || null,
    },
    model: model ? {
      id: model.id || '',
      name: model.name || '',
      status: model.status || 'active',
    } : null,
    intelligence: {
      analysis: analysis || null,
      objective: plan?.objective || '',
      confidence: plan?.confidence ?? null,
    },
    strategy: plan ? {
      formatId: plan.formatId || '',
      formatLabel: plan.formatLabel || '',
      objective: plan.objective || '',
      hook: plan.hook || '',
      cta: plan.cta || '',
      audio: plan.videoStrategy?.audioLabel || '',
      duration: plan.duration || '',
      sceneCount: plan.sceneCount || 0,
      budget: plan.budgetLabel || '',
      rationale: plan.rationale || '',
      action: plan.action || '',
      environment: plan.environment || '',
      visualApproach: plan.visualApproach || null,
    } : null,
    creative: {
      concept: concept || null,
      image: image || null,
    },
    storyboard: Array.isArray(storyboard) ? storyboard : [],
    video: video || null,
    copy: copy || null,
    campaign: campaign || null,
    results: results || {},
    timeline: [
      { stage: 'product', status: 'completed', at: createdAt },
      ...(plan ? [{ stage: 'strategy', status: 'completed', at: createdAt }] : []),
      ...(image ? [{ stage: 'creative', status: 'completed', at: createdAt }] : []),
      ...(storyboard?.length ? [{ stage: 'storyboard', status: 'completed', at: createdAt }] : []),
      ...(video ? [{ stage: 'video', status: 'completed', at: createdAt }] : []),
    ],
  }
}

export function updateContentProject(project, patch = {}) {
  return {
    ...project,
    ...patch,
    updatedAt: new Date().toISOString(),
  }
}

export function getProjectStage(project) {
  if (!project) return 'product'
  if (project.video) return 'content'
  if (project.storyboard?.length) return 'storyboard'
  if (project.creative?.image) return 'creative'
  if (project.strategy) return 'strategy'
  return 'product'
}
