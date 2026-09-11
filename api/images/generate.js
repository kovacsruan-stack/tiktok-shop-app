import { handleImageGeneration } from '../../server/mediaHandlers.js'
import { authorizeServerless, readJsonRequest } from '../../server/serverlessSecurity.js'

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request) {
  const auth = authorizeServerless(request, '/api/images/generate')
  if (!auth.ok) return jsonResponse({ ok: false, error: { code: auth.code, message: auth.message, retryable: false } }, auth.status)

  try {
    const body = await readJsonRequest(request)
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
