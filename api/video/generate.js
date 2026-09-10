import { handleVideoGeneration, handleVideoStatus } from '../../server/mediaHandlers.js'

function jsonResponse(payload, status = 200) {
  return Response.json(payload, { status })
}

export async function POST(request) {
  try {
    const body = await request.json()
    const result = await handleVideoGeneration(body, process.env)
    return jsonResponse(result.payload, result.status)
  } catch (error) {
    return jsonResponse({ error: error.message || 'Erro ao gerar vídeo.' }, 500)
  }
}

export async function GET(request) {
  try {
    const interactionId = new URL(request.url).searchParams.get('interactionId')
    const result = await handleVideoStatus(interactionId, process.env)
    return jsonResponse(result.payload, result.status)
  } catch (error) {
    return jsonResponse({ error: error.message || 'Erro ao consultar vídeo.' }, error.status || 500)
  }
}
