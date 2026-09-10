const storageKey = 'achados-em-1-min-learning-events-v1'

function readEvents() {
  if (typeof window === 'undefined') return []

  try {
    return JSON.parse(window.localStorage.getItem(storageKey) || '[]')
  } catch {
    return []
  }
}

function writeEvents(events) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(storageKey, JSON.stringify(events))
  }
}

export const learningEventTypes = {
  productSelected: 'product_selected',
  strategySelected: 'strategy_selected',
  conceptSelected: 'concept_selected',
  imageGenerated: 'image_generated',
  imageApproved: 'image_approved',
  imageRejected: 'image_rejected',
  videoGenerated: 'video_generated',
  videoEdited: 'video_edited',
  videoApproved: 'video_approved',
  videoRejected: 'video_rejected',
  campaignCreated: 'campaign_created',
  campaignApproved: 'campaign_approved',
  campaignPublished: 'campaign_published',
  metricRecorded: 'metric_recorded',
}

export function createLearningEvent(type, payload = {}) {
  return {
    id: `learning-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    timestamp: new Date().toISOString(),
    productId: payload.productId || '',
    strategyId: payload.strategyId || '',
    conceptId: payload.conceptId || '',
    assetId: payload.assetId || '',
    campaignId: payload.campaignId || '',
    metadata: payload.metadata || {},
  }
}

export function recordLearningEvent(type, payload = {}) {
  const event = createLearningEvent(type, payload)
  const events = [...readEvents(), event].slice(-500)
  writeEvents(events)
  return event
}

export function listLearningEvents() {
  return readEvents()
}
