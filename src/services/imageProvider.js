const providerMode = import.meta.env.VITE_IMAGE_PROVIDER || 'mock'

function createMockImage(concept) {
  const label = encodeURIComponent(concept.variation || 'Conceito visual')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1024" viewBox="0 0 768 1024"><rect width="768" height="1024" fill="#0d1713"/><rect x="48" y="48" width="672" height="928" rx="28" fill="#13221b"/><text x="384" y="470" text-anchor="middle" fill="#b7ff35" font-family="Arial" font-size="32">PRÉVIA MOCK</text><text x="384" y="520" text-anchor="middle" fill="#84958e" font-family="Arial" font-size="22">${label}</text></svg>`

  return {
    id: `${concept.id}-preview`,
    conceptId: concept.id,
    status: 'generated',
    url: `data:image/svg+xml;charset=UTF-8,${svg}`,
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
      let message = 'Não foi possível gerar as imagens pelo provider configurado.'
      try {
        const data = await response.json()
        message = data?.error || message
      } catch {
        // Keep the fallback message when the server does not return JSON.
      }
      throw new Error(message)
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
