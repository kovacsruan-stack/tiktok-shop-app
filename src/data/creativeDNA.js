export function createCreativeDNA({ product = {}, plan = {}, concept = {}, video = {}, copy = {}, storyboard = [] } = {}) {
  const analysis = plan.analysis || product.aiAnalysis || {}
  const benefits = product.benefits || analysis.benefits || []
  const demonstrations = product.demonstrations || analysis.demonstrations || []
  return {
    productProblem: product.problem || analysis.problem || product.reason || '',
    targetAudience: product.audience || analysis.audience || '',
    desiredTransformation: benefits[0] || '',
    visualDemo: demonstrations[0] || analysis.idealApproach || '',
    mainBenefits: benefits,
    objections: product.objections || [],
    salesAngle: plan.angle || analysis.angleRecommendation || '',
    hookAngles: [plan.hook, ...(plan.hookAngles || [])].filter(Boolean),
    recommendedFormats: plan.recommendedFormats || [plan.formatLabel || plan.formatId].filter(Boolean),
    visualStyles: [plan.visualApproach?.style, concept.style].filter(Boolean),
    videoPotential: product.aiVideo ?? 0,
    ugcPotential: product.aiVideo ?? 0,
    demonstrationPotential: product.demo ?? 0,
    storytellingPotential: product.viral ?? 0,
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
