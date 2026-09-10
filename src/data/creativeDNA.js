export function createCreativeDNA({ product = {}, plan = {}, concept = {}, video = {}, copy = {}, storyboard = [] } = {}) {
  return {
    productCategory: product.category || '',
    format: plan.formatLabel || plan.formatId || '',
    hookType: plan.hook || '',
    model: plan.model?.name || '',
    environment: plan.environment || '',
    framing: plan.framing || '',
    cameraMovement: plan.visualApproach?.camera || '',
    lighting: plan.visualApproach?.lighting || '',
    duration: video.durationLabel || plan.duration || '',
    audio: plan.videoStrategy?.audioLabel || plan.audio || '',
    speech: Boolean(plan.speech || plan.audio === 'speech'),
    cta: copy.cta || plan.cta || '',
    sceneCount: storyboard.length || plan.sceneCount || 0,
    concept: concept.scene || concept.variation || '',
  }
}

export function extractCreativeDNA(content = {}) {
  return content.dna || createCreativeDNA({
    product: content.product || { category: content.productCategory },
    plan: content.strategy || {},
    concept: content.approvedConcept,
    video: content.video,
    copy: content.copy,
    storyboard: content.storyboard,
  })
}
