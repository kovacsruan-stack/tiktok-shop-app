/* global process */

const MODEL = process.env.GEMINI_VIDEO_MODEL || 'gemini-omni-1.1-flash'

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

    if (!apiKey) {
      return Response.json(
        { error: 'GEMINI_API_KEY não configurada no servidor.' },
        { status: 500 },
      )
    }

    if (!prompt) {
      return Response.json({ error: 'Prompt de vídeo é obrigatório.' }, { status: 400 })
    }

    const input = []
    if (image) input.push({ type: 'image', data: image.data, mime_type: image.mimeType })
    input.push({ type: 'text', text: prompt })

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: MODEL,
        input,
        generation_config: {
          video_config: { task },
        },
        response_format: {
          type: 'video',
          aspect_ratio: aspectRatio,
          resolution,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(errorText || 'Falha no provider de vídeo.')
    }

    const data = await response.json()
    const videoData = data?.output_video?.data

    return Response.json({
      id: data?.id || null,
      status: data?.status || 'completed',
      provider: 'google',
      model: MODEL,
      url: videoData ? `data:video/mp4;base64,${videoData}` : '',
    })
  } catch (error) {
    return Response.json(
      { error: error.message || 'Erro ao gerar vídeo.' },
      { status: 500 },
    )
  }
}
