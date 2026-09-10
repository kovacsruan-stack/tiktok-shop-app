export const generationStatuses = {
  idle: 'idle',
  generating: 'generating',
  generated: 'generated',
  error: 'error',
}

export const generationRecordStatuses = {
  queued: 'queued',
  generating: 'generating',
  generated: 'generated',
  approved: 'approved',
  rejected: 'rejected',
  error: 'error',
}

export function createGenerationRecord({
  workspaceId,
  providerId,
  model,
  productId,
  creativeId,
  approvedImageId = '',
  strategyId = '',
  storyboardId = '',
  sceneId = '',
  task = 'image_generation',
  aspectRatio = '9:16',
  resolution = '1024x1536',
  duration = '',
  audioMode = 'none',
  version = 1,
  prompt,
  status = generationRecordStatuses.queued,
  createdAt = new Date().toISOString(),
}) {
  return {
    id: `gen-${creativeId}-${createdAt}`,
    workspaceId,
    providerId,
    model,
    productId,
    creativeId,
    approvedImageId,
    strategyId,
    storyboardId,
    sceneId,
    task,
    aspectRatio,
    resolution,
    duration,
    audioMode,
    version,
    prompt,
    status,
    createdAt,
  }
}

function matchesReference(record, reference) {
  if (typeof reference === 'string') {
    return record.creativeId === reference
  }

  if (!reference || typeof reference !== 'object') {
    return false
  }

  return record.creativeId === reference.creativeId && (
    typeof reference.version !== 'number' || record.version === reference.version
  )
}

export function updateGenerationRecordsStatus(records, references, nextStatus) {
  return records.map(record => (
    references.some(reference => matchesReference(record, reference))
      ? { ...record, status: nextStatus }
      : record
  ))
}

export function selectApprovedConcepts(concepts, approvedIndexes) {
  return concepts.filter(concept => approvedIndexes.includes(concept.index))
}

export function buildGenerationSummary(concepts) {
  return {
    total: concepts.length,
    vertical: concepts.filter(concept => concept.formatId).length,
    readyForVideo: concepts.filter(concept => concept.status === 'aprovado').length,
  }
}
