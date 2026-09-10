const providerMode = import.meta.env.VITE_VIDEO_PROVIDER || 'mock'

function createMockVideo(concept) {
  return {
    id: `${concept.id || 'video'}-preview`,
    status: 'generated',
    provider: 'mock',
    model: 'mock-video',
    url: '',
    prompt: concept.prompt || '',
  }
}

export async function generateVideo({ prompt, image, task = 'image_to_video', aspectRatio = '9:16', resolution = '720p' }) {
  if (providerMode !== 'api') {
    await new Promise(resolve => setTimeout(resolve, 900))
    return createMockVideo({ id: 'video', prompt })
  }

  const response = await fetch('/api/video/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, image, task, aspectRatio, resolution }),
  })

  if (!response.ok) {
    let message = 'Não foi possível iniciar a geração do vídeo.'
    try {
      const data = await response.json()
      message = data?.error || message
    } catch {
      // Keep the fallback message when the server does not return JSON.
    }
    throw new Error(message)
  }

  return response.json()
}

export async function getVideoStatus(operation) {
  if (!operation) throw new Error('Operação de vídeo não informada.')
  if (providerMode !== 'api') return { status: 'completed', provider: 'mock', url: '' }

  const response = await fetch(`/api/video/generate?operation=${encodeURIComponent(operation)}`)
  if (!response.ok) {
    let message = 'Não foi possível consultar o vídeo.'
    try {
      const data = await response.json()
      message = data?.error || message
    } catch {
      // Keep the fallback message.
    }
    throw new Error(message)
  }

  return response.json()
}

export function getVideoProviderMode() {
  return providerMode
}
