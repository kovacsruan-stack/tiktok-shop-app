import { handleImageGeneration } from '../../server/mediaHandlers.js'

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status })
}

export async function POST(request) {
  try {
    const body = await request.json()
    const result = await handleImageGeneration(body, process.env)
    return jsonResponse(result.payload, result.status)
  } catch (error) {
    return jsonResponse({
      ok: false,
      error: {
        code: error.code || 'IMAGE_ENDPOINT_ERROR',
        message: error.message || 'Erro ao gerar imagens.',
        provider: 'image-endpoint',
        retryable: error.status !== 400,
      },
    }, error.status || 500)
  }
}
