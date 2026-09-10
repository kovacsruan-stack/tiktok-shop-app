export const generationStatuses = {
  idle: 'idle',
  generating: 'generating',
  ready: 'ready',
  error: 'error',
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
