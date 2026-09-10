import http from 'node:http'
import { handleImageGeneration, handleVideoGeneration, handleVideoStatus } from './mediaHandlers.js'
import { extractTikTokProduct } from './productImport.js'
import { buildTikTokAuthorizationUrl, getTikTokConnectionStatus, handleTikTokCallback } from './tiktokAuth.js'
import { getProviderSecret, isSupportedProvider, listProviderSecrets, removeProviderSecret, saveProviderSecret } from './providerSecrets.js'

const port = Number(process.env.PORT || 8787)

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(payload))
}

function redirect(response, location) {
  response.writeHead(302, { Location: location, 'Cache-Control': 'no-store' })
  response.end()
}

async function readJsonBody(request) {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  const rawBody = Buffer.concat(chunks).toString('utf8')
  return rawBody ? JSON.parse(rawBody) : {}
}

async function buildRuntimeEnv() {
  const [openaiKey, googleKey] = await Promise.all([
    getProviderSecret('openai'),
    getProviderSecret('google'),
  ])

  return {
    ...process.env,
    OPENAI_API_KEY: openaiKey || process.env.OPENAI_API_KEY || '',
    GEMINI_API_KEY: googleKey || process.env.GEMINI_API_KEY || '',
    IMAGE_PROVIDER: openaiKey ? 'api' : (process.env.IMAGE_PROVIDER || 'mock'),
    VIDEO_PROVIDER: googleKey ? 'api' : (process.env.VIDEO_PROVIDER || 'mock'),
  }
}

async function testProvider(providerId, apiKey) {
  if (providerId === 'openai') {
    const result = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    })
    return { ok: result.ok, status: result.status }
  }

  if (providerId === 'google') {
    const result = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', {
      headers: { 'x-goog-api-key': apiKey },
    })
    return { ok: result.ok, status: result.status }
  }

  return { ok: false, status: 400 }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://localhost:${port}`)
  const isVideoStatus = request.method === 'GET' && (url.pathname === '/api/video/status' || url.pathname === '/api/video/generate')
  const isMediaPost = request.method === 'POST' && ['/api/images/generate', '/api/video/generate'].includes(url.pathname)
  const isProductImport = request.method === 'POST' && url.pathname === '/api/product/import'
  const isProviderList = request.method === 'GET' && url.pathname === '/api/providers'
  const isProviderSave = request.method === 'POST' && url.pathname === '/api/providers'
  const isProviderTest = request.method === 'POST' && url.pathname === '/api/providers/test'
  const isProviderDelete = request.method === 'DELETE' && url.pathname.startsWith('/api/providers/')
  const isTikTokAuthorize = request.method === 'GET' && url.pathname === '/api/tiktok/authorize'
  const isTikTokCallback = request.method === 'GET' && url.pathname === '/api/tiktok/callback'
  const isTikTokStatus = request.method === 'GET' && url.pathname === '/api/tiktok/status'

  if (!isVideoStatus && !isMediaPost && !isProductImport && !isProviderList && !isProviderSave && !isProviderTest && !isProviderDelete && !isTikTokAuthorize && !isTikTokCallback && !isTikTokStatus) {
    return sendJson(response, 404, { error: 'Rota não encontrada.' })
  }

  try {
    if (isTikTokAuthorize) {
      const { url: authorizationUrl } = buildTikTokAuthorizationUrl()
      return redirect(response, authorizationUrl)
    }

    if (isTikTokCallback) {
      try {
        await handleTikTokCallback({
          code: url.searchParams.get('code'),
          state: url.searchParams.get('state'),
          error: url.searchParams.get('error'),
        })
        const appUrl = process.env.TIKTOK_SHOP_SUCCESS_URL || '/?tiktok=connected'
        return redirect(response, appUrl)
      } catch (error) {
        const failureUrl = new URL(process.env.TIKTOK_SHOP_FAILURE_URL || '/', url.origin)
        failureUrl.searchParams.set('tiktok', 'error')
        failureUrl.searchParams.set('message', error.message || 'Não foi possível conectar o TikTok Shop.')
        return redirect(response, failureUrl.toString())
      }
    }

    if (isTikTokStatus) return sendJson(response, 200, { ok: true, connections: await getTikTokConnectionStatus() })

    if (isProviderList) return sendJson(response, 200, { ok: true, providers: await listProviderSecrets() })

    if (isProviderSave) {
      const body = await readJsonBody(request)
      const providerId = String(body.providerId || '')
      await saveProviderSecret(providerId, body.apiKey)
      return sendJson(response, 200, { ok: true, providerId })
    }

    if (isProviderTest) {
      const body = await readJsonBody(request)
      const providerId = String(body.providerId || '')
      if (!isSupportedProvider(providerId)) return sendJson(response, 400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } })
      const apiKey = String(body.apiKey || await getProviderSecret(providerId) || '').trim()
      if (!apiKey) return sendJson(response, 400, { ok: false, error: { code: 'PROVIDER_KEY_MISSING', message: 'Nenhuma API Key configurada.' } })
      const result = await testProvider(providerId, apiKey)
      return sendJson(response, result.ok ? 200 : result.status, {
        ok: result.ok,
        providerId,
        error: result.ok ? undefined : { code: 'PROVIDER_AUTH_ERROR', message: 'A API Key foi rejeitada pelo provider.' },
      })
    }

    if (isProviderDelete) {
      const providerId = decodeURIComponent(url.pathname.split('/').pop() || '')
      await removeProviderSecret(providerId)
      return sendJson(response, 200, { ok: true, providerId })
    }

    const runtimeEnv = await buildRuntimeEnv()

    if (isVideoStatus) {
      const interactionId = url.searchParams.get('interactionId')
      const result = await handleVideoStatus(interactionId, runtimeEnv)
      return sendJson(response, result.status, result.payload)
    }

    const body = await readJsonBody(request)
    if (isProductImport) {
      if (!body.url) return sendJson(response, 400, { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } })
      const result = await extractTikTokProduct(body.url)
      return sendJson(response, result.ok ? 200 : 400, result)
    }

    const result = url.pathname === '/api/images/generate'
      ? await handleImageGeneration(body, runtimeEnv)
      : await handleVideoGeneration(body, runtimeEnv)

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
