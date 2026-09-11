import { createCreativeDNA } from './creativeDNA'
import { calculatePerformanceMetrics } from './performanceMetrics'
import { createContentProject } from './contentProject'

export const contentStatuses = {
  inProduction: 'Em produção',
  ready: 'Pronto',
  favorite: 'Favorito',
  draft: 'draft',
  imageApproved: 'image-approved',
  storyboardApproved: 'storyboard-approved',
  videoGenerated: 'video-generated',
  published: 'published',
  archived: 'archived',
}

export const feedbackReasons = [
  'Movimento',
  'Cenário',
  'Roupa',
  'Enquadramento',
  'Produto',
  'Expressão',
  'Roteiro',
  'Áudio',
  'Outro',
]

export function createEmptyMetrics() {
  return {
    views: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    clicks: 0,
    conversions: 0,
    saves: 0,
  }
}

export function createContentRecord({
  workspaceId,
  product,
  analysis,
  plan,
  approvedImage,
  approvedConcept,
  storyboard,
  selectedVideo,
  copy,
  results = createEmptyMetrics(),
  feedback = null,
  provider = {},
  campaign = null,
  model = null,
}) {
  const createdAt = new Date().toISOString()
  const calculatedResults = calculatePerformanceMetrics(results)
  const project = createContentProject({
    workspaceId,
    product,
    model,
    plan,
    analysis,
    concept: approvedConcept,
    image: approvedImage,
    storyboard,
    video: selectedVideo,
    copy,
    campaign,
    results: calculatedResults,
  })

  return {
    id: `content-${product.id}-${createdAt}`,
    projectId: project.id,
    project,
    workspaceId,
    type: 'Vídeo UGC',
    status: selectedVideo ? contentStatuses.ready : contentStatuses.inProduction,
    productId: product.id,
    productName: product.name,
    thumbnail: selectedVideo?.thumbnailUrl || approvedImage?.url || '',
    duration: selectedVideo?.durationLabel || plan.duration,
    version: selectedVideo?.version || 1,
    createdAt,
    updatedAt: createdAt,
    platform: 'export',
    publicationStatus: 'draft',
    scheduledAt: '',
    publishedAt: '',
    caption: copy?.caption || '',
    hashtags: copy?.hashtags || [],
    isAIGC: true,
    externalId: '',
    objective: plan.objective,
    strategy: {
      id: `${product.id}-${plan.formatId}-${plan.objectiveSlug}`,
      hook: plan.hook,
      format: plan.formatLabel,
      audio: plan.videoStrategy.audioLabel,
      duration: plan.duration,
      rationale: plan.rationale,
      action: plan.action,
      style: plan.visualApproach?.style || '',
      cta: plan.cta,
    },
    dna: {
      ...createCreativeDNA({ product, plan, concept: approvedConcept, video: selectedVideo, copy, storyboard }),
      hook: plan.hook,
      product: product.name,
      scene: approvedConcept?.scene || storyboard?.[0]?.title || '',
      action: plan.action,
      style: plan.visualApproach?.style || '',
      strategy: plan.rationale,
    },
    analysis,
    approvedImage,
    approvedConcept,
    storyboard,
    video: selectedVideo,
    copy,
    campaign,
    results: calculatedResults,
    feedback,
    score: product.opportunityScore || null,
    provider: {
      image: approvedImage?.provider || '',
      video: selectedVideo?.provider || '',
      ...provider,
    },
    metadata: {
      source: product.source || 'mock',
      isMock: product.source === 'mock' || selectedVideo?.provider === 'mock-video',
    },
  }
}
