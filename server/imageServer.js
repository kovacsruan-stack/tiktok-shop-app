import http from 'node:http'
import { handleImageGeneration, handleVideoGeneration, handleVideoStatus } from './mediaHandlers.js'
import { extractTikTokProduct } from './productImport.js'
import { getProviderSecret, isSupportedProvider, listProviderSecrets, removeProviderSecret, saveProviderSecret } from './providerSecrets.js'

const port = Number(process.env.PORT || 8787)

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(payload))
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

async function readProviderResponse(response) {
  const text = await response.text().catch(() => '')
  if (!text) return { message: '', details: null }
  try {
    const details = JSON.parse(text)
    return {
      message: details?.error?.message || details?.message || '',
      details,
    }
  } catch {
    return { message: text.slice(0, 300), details: null }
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
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: 'application/json',
        },
      })
    } else if (providerId === 'google') {
      result = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', {
        headers: {
          'x-goog-api-key': apiKey,
          Accept: 'application/json',
        },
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
  return {
    ok: false,
    status: result.status,
    message: providerFailure(providerId, result.status, parsed.message),
  }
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

  if (!isVideoStatus && !isMediaPost && !isProductImport && !isProviderList && !isProviderSave && !isProviderTest && !isProviderDelete) {
    return sendJson(response, 404, { error: 'Rota não encontrada.' })
  }

  try {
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
        error: result.ok ? undefined : { code: 'PROVIDER_AUTH_ERROR', message: result.message },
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
