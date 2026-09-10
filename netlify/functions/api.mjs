import { handleImageGeneration, handleVideoGeneration, handleVideoStatus } from '../../server/mediaHandlers.js'
import { extractTikTokProduct } from '../../server/productImport.js'
import { getProviderSecret, isSupportedProvider, listProviderSecrets, removeProviderSecret, saveProviderSecret } from '../../server/providerSecrets.js'

function jsonResponse(status, payload) {
  return Response.json(payload, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  })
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

export default async (request) => {
  const url = new URL(request.url)
  const { pathname } = url
  const method = request.method.toUpperCase()

  const isVideoStatus = method === 'GET' && (pathname === '/api/video/status' || pathname === '/api/video/generate')
  const isMediaPost = method === 'POST' && ['/api/images/generate', '/api/video/generate'].includes(pathname)
  const isProductImport = method === 'POST' && pathname === '/api/product/import'
  const isProviderList = method === 'GET' && pathname === '/api/providers'
  const isProviderSave = method === 'POST' && pathname === '/api/providers'
  const isProviderTest = method === 'POST' && pathname === '/api/providers/test'
  const isProviderDelete = method === 'DELETE' && pathname.startsWith('/api/providers/')

  if (!isVideoStatus && !isMediaPost && !isProductImport && !isProviderList && !isProviderSave && !isProviderTest && !isProviderDelete) {
    return jsonResponse(404, { error: 'Rota não encontrada.' })
  }

  try {
    if (isProviderList) {
      return jsonResponse(200, { ok: true, providers: await listProviderSecrets() })
    }

    if (isProviderSave) {
      const body = await request.json()
      const providerId = String(body.providerId || '')
      await saveProviderSecret(providerId, body.apiKey)
      return jsonResponse(200, { ok: true, providerId })
    }

    if (isProviderTest) {
      const body = await request.json()
      const providerId = String(body.providerId || '')
      if (!isSupportedProvider(providerId)) {
        return jsonResponse(400, {
          ok: false,
          error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' },
        })
      }

      const apiKey = String(body.apiKey || await getProviderSecret(providerId) || '').trim()
      if (!apiKey) {
        return jsonResponse(400, {
          ok: false,
          error: { code: 'PROVIDER_KEY_MISSING', message: 'Nenhuma API Key configurada.' },
        })
      }

      const result = await testProvider(providerId, apiKey)
      return jsonResponse(result.ok ? 200 : result.status, {
        ok: result.ok,
        providerId,
        ...(result.ok ? {} : {
          error: {
            code: 'PROVIDER_AUTH_ERROR',
            message: 'A API Key foi rejeitada pelo provider.',
          },
        }),
      })
    }

    if (isProviderDelete) {
      const providerId = decodeURIComponent(pathname.split('/').pop() || '')
      await removeProviderSecret(providerId)
      return jsonResponse(200, { ok: true, providerId })
    }

    const runtimeEnv = await buildRuntimeEnv()

    if (isVideoStatus) {
      const interactionId = url.searchParams.get('interactionId')
      const result = await handleVideoStatus(interactionId, runtimeEnv)
      return jsonResponse(result.status, result.payload)
    }

    const body = await request.json()

    if (isProductImport) {
      if (!body.url) {
        return jsonResponse(400, {
          ok: false,
          error: {
            code: 'PRODUCT_URL_REQUIRED',
            message: 'Cole o link do produto para importar.',
            provider: 'product-import',
            retryable: false,
          },
        })
      }

      const result = await extractTikTokProduct(body.url)
      return jsonResponse(result.ok ? 200 : 400, result)
    }

    const result = pathname === '/api/images/generate'
      ? await handleImageGeneration(body, runtimeEnv)
      : await handleVideoGeneration(body, runtimeEnv)

    return jsonResponse(result.status, result.payload)
  } catch (error) {
    return jsonResponse(error.status || 500, {
      ok: false,
      error: {
        code: error.code || 'MEDIA_ENDPOINT_ERROR',
        message: error.message || 'Erro ao processar mídia.',
        provider: 'media-endpoint',
        retryable: error.status !== 400,
      },
    })
  }
}

export const config = {
  path: '/api/*',
  memory: 2048,
}
