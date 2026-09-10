/* global process */

const MODEL = process.env.GEMINI_VIDEO_MODEL || 'veo-3.1-generate-preview'
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'

function parseDataUrl(value = '') {
  const match = value.match(/^data:([^;]+);base64,(.+)$/)
  if (!match) return null
  return { mimeType: match[1], data: match[2] }
}

export async function POST(request) {
  try {
    const body = await request.json()
    const prompt = String(body?.prompt || '').trim()
    const image = parseDataUrl(body?.image || '')
    const task = body?.task || 'image_to_video'
    const aspectRatio = body?.aspectRatio || '9:16'
    const resolution = body?.resolution || '720p'
    const apiKey = process.env.GEMINI_API_KEY

    if (!apiKey) return Response.json({ error: 'GEMINI_API_KEY não configurada no servidor.' }, { status: 500 })
    if (!prompt) return Response.json({ error: 'Prompt de vídeo é obrigatório.' }, { status: 400 })

    const instance = { prompt }
    if (image && task === 'image_to_video') {
      instance.image = { inlineData: { mimeType: image.mimeType, data: image.data } }
    }

    const response = await fetch(`${BASE_URL}/models/${MODEL}:predictLongRunning`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        instances: [instance],
        parameters: { aspectRatio, resolution, numberOfVideos: 1 },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(errorText || 'Falha ao iniciar o provider de vídeo.')
    }

    const data = await response.json()
    return Response.json({
      id: data?.name || null,
      operation: data?.name || null,
      status: data?.done ? 'completed' : 'processing',
      provider: 'google',
      model: MODEL,
    })
  } catch (error) {
    return Response.json({ error: error.message || 'Erro ao iniciar vídeo.' }, { status: 500 })
  }
}

export async function GET(request) {
  try {
    const operation = new URL(request.url).searchParams.get('operation')
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return Response.json({ error: 'GEMINI_API_KEY não configurada no servidor.' }, { status: 500 })
    if (!operation) return Response.json({ error: 'Operação de vídeo não informada.' }, { status: 400 })

    const safeOperation = operation.replace(`${BASE_URL}/`, '')
    const response = await fetch(`${BASE_URL}/${safeOperation}`, { headers: { 'x-goog-api-key': apiKey } })
    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(errorText || 'Falha ao consultar operação de vídeo.')
    }

    const data = await response.json()
    const video = data?.response?.generateVideoResponse?.generatedSamples?.[0]?.video

    return Response.json({
      id: operation,
      status: data?.done ? (data?.error ? 'failed' : 'completed') : 'processing',
      provider: 'google',
      model: MODEL,
      url: video?.uri || '',
      error: data?.error?.message || '',
    })
  } catch (error) {
    return Response.json({ error: error.message || 'Erro ao consultar vídeo.' }, { status: 500 })
  }
}
