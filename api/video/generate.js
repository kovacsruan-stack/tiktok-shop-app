import { handleVideoGeneration, handleVideoStatus } from '../../server/mediaHandlers.js'
import { authorizeServerless, readJsonRequest } from '../../server/serverlessSecurity.js'

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request) {
  const auth = authorizeServerless(request, '/api/video/generate')
  if (!auth.ok) return jsonResponse({ ok: false, error: { code: auth.code, message: auth.message, retryable: false } }, auth.status)

  try {
    const body = await readJsonRequest(request)
    const result = await handleVideoGeneration(body, process.env)
    return jsonResponse(result.payload, result.status)
  } catch (error) {
    return jsonResponse({ error: error.message || 'Erro ao gerar vídeo.' }, error.status || 500)
  }
}

export async function GET(request) {
  const auth = authorizeServerless(request, '/api/video/generate')
  if (!auth.ok) return jsonResponse({ ok: false, error: { code: auth.code, message: auth.message, retryable: false } }, auth.status)

  try {
    const interactionId = new URL(request.url).searchParams.get('interactionId')
    const result = await handleVideoStatus(interactionId, process.env)
    return jsonResponse(result.payload, result.status)
  } catch (error) {
    return jsonResponse({ error: error.message || 'Erro ao consultar vídeo.' }, error.status || 500)
  }
}
