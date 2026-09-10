const providerMode = import.meta.env.VITE_IMAGE_PROVIDER || 'mock'

function createMockImage(concept) {
  return {
    id: `${concept.id}-preview`,
    conceptId: concept.id,
    status: 'generated',
    url: '',
    prompt: concept.prompt,
    provider: 'mock',
  }
}

export async function generateImages(concepts) {
  if (!concepts.length) return []

  if (providerMode === 'api') {
    const response = await fetch('/api/images/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ concepts }),
    })

    if (!response.ok) {
      throw new Error('Não foi possível gerar as imagens pelo provider configurado.')
    }

    const data = await response.json()
    return data.images || []
  }

  await new Promise(resolve => setTimeout(resolve, 700))
  return concepts.map(createMockImage)
}

export function getImageProviderMode() {
  return providerMode
}
