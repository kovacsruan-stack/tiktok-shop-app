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

async function readProviderResponse(response) {
  const text = await response.text().catch(() => '')
  if (!text) return { message: '' }
  try {
    const details = JSON.parse(text)
    return { message: details?.error?.message || details?.message || '' }
  } catch {
    return { message: text.slice(0, 300) }
  }
}

function providerFailure(providerId, status, providerMessage = '') {
  if (status === 401) {
    return providerId === 'openai'
      ? 'A OpenAI API Key foi rejeitada (401). Verifique se a chave foi criada no projeto correto e se continua ativa.'
      : 'A chave do Google Gemini foi rejeitada (401). Crie uma chave atual no Google AI Studio e use uma chave de autorização.'
  }
  if (status === 403) {
    return providerId === 'openai'
      ? 'A OpenAI recusou a solicitação (403). Verifique permissões do projeto/organização e o acesso à API.'
      : 'O Google Gemini recusou a solicitação (403). Verifique as restrições da chave, o projeto e se a API Gemini está habilitada.'
  }
  if (status === 429) {
    return providerId === 'openai'
      ? 'A OpenAI respondeu 429. A chave pode estar sem quota/créditos ou ter atingido um limite de uso.'
      : 'O Google Gemini respondeu 429. A chave pode ter atingido o limite de uso da sua cota.'
  }
  if (providerMessage) return `${providerId === 'openai' ? 'OpenAI' : 'Google Gemini'}: ${providerMessage}`
  return `O provider respondeu HTTP ${status}.`
}

async function testProvider(providerId, apiKey) {
  let result
  try {
    if (providerId === 'openai') {
      result = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      })
    } else if (providerId === 'google') {
      result = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', {
        headers: { 'x-goog-api-key': apiKey, Accept: 'application/json' },
      })
    } else {
      return { ok: false, status: 400, message: 'Provider não suportado.' }
    }
  } catch (error) {
    return {
      ok: false,
      status: 502,
      message: `Não foi possível alcançar ${providerId === 'openai' ? 'a OpenAI' : 'o Google Gemini'} a partir do servidor. ${error.message || ''}`.trim(),
    }
  }

  if (result.ok) return { ok: true, status: result.status }
  const parsed = await readProviderResponse(result)
  return { ok: false, status: result.status, message: providerFailure(providerId, result.status, parsed.message) }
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
    if (isProviderList) return jsonResponse(200, { ok: true, providers: await listProviderSecrets() })

    if (isProviderSave) {
      const body = await request.json()
      const providerId = String(body.providerId || '')
      await saveProviderSecret(providerId, body.apiKey)
      return jsonResponse(200, { ok: true, providerId })
    }

    if (isProviderTest) {
      const body = await request.json()
      const providerId = String(body.providerId || '')
      if (!isSupportedProvider(providerId)) return jsonResponse(400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } })

      const apiKey = String(body.apiKey || await getProviderSecret(providerId) || '').trim()
      if (!apiKey) return jsonResponse(400, { ok: false, error: { code: 'PROVIDER_KEY_MISSING', message: 'Nenhuma API Key configurada.' } })

      const result = await testProvider(providerId, apiKey)
      return jsonResponse(result.ok ? 200 : result.status, {
        ok: result.ok,
        providerId,
        ...(result.ok ? {} : { error: { code: 'PROVIDER_AUTH_ERROR', message: result.message } }),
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
      if (!body.url) return jsonResponse(400, { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } })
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
}
