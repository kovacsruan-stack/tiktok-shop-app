import http from 'node:http'
import { handleImageGeneration, handleVideoGeneration, handleVideoStatus } from './mediaHandlers.js'
import { extractTikTokProduct } from './productImport.js'

const port = Number(process.env.PORT || 8787)

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(payload))
}

const server = http.createServer(async (request, response) => {
  const isVideoStatus = request.method === 'GET' && (
    request.url.startsWith('/api/video/status') ||
    request.url.startsWith('/api/video/generate')
  )
  const isMediaPost = request.method === 'POST' && ['/api/images/generate', '/api/video/generate'].includes(request.url)
  const isProductImport = request.method === 'POST' && request.url === '/api/product/import'

  if (!isVideoStatus && !isMediaPost && !isProductImport) {
    return sendJson(response, 404, { error: 'Rota não encontrada.' })
  }

  try {
    if (isVideoStatus) {
      const interactionId = new URL(request.url, `http://localhost:${port}`).searchParams.get('interactionId')
      const result = await handleVideoStatus(interactionId, process.env)
      return sendJson(response, result.status, result.payload)
    }

    const chunks = []

    for await (const chunk of request) {
      chunks.push(chunk)
    }

    const rawBody = Buffer.concat(chunks).toString('utf8')
    const body = rawBody ? JSON.parse(rawBody) : {}
    if (isProductImport) {
      if (!body.url) return sendJson(response, 400, { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } })
      const result = await extractTikTokProduct(body.url)
      return sendJson(response, result.ok ? 200 : 400, result)
    }

    const result = request.url === '/api/images/generate'
      ? await handleImageGeneration(body, process.env)
      : await handleVideoGeneration(body, process.env)

    return sendJson(response, result.status, result.payload)
  } catch (error) {
    return sendJson(response, error.status || 500, {
      ok: false,
      error: {
        code: error.code || 'MEDIA_ENDPOINT_ERROR',
        message: error.message || 'Erro ao processar mídia.',
        provider: 'media-endpoint',
        retryable: error.status !== 400,
      },
    })
  }
})

server.listen(port, () => {
  console.log(`Media API running on http://localhost:${port}`)
})
