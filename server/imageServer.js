import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleImageGeneration, handleVideoGeneration, handleVideoStatus } from './mediaHandlers.js'
import { extractTikTokProductEnhanced } from './productImportEnhanced.js'
import { discoverPublicProducts } from './publicDiscoveryFast.js'
import { deleteProviderSecret, getProviderSecret, listProviderSecrets, setProviderSecret } from './providerSecrets.js'
import { analyzeModelReferences } from './modelAnalysis.js'
import { generateCreativePlan } from './creativePlan.js'
import { analyzeProductWithOpenAI, mergeAiProduct } from './productAi.js'
import { assertSafeExternalUrl, authenticateRequest, enforceRateLimit, getClientIp, maxRequestBytes } from './security.js'
import { securityHeaders } from './securityHeaders.js'
import { runIdempotentMedia } from './idempotentMedia.js'
import { runRoutedAi } from './aiRouterAdapter.js'
import { getEngineeringMetrics, recordEngineeringAudit, recordEngineeringMetric } from './engineeringStore.js'
import { getAiCredits, getCreditCatalog, refundCreditReservation, reserveMediaCredits, commitCreditReservation, linkCreditReservation } from './aiCredits.js'

const port = Number(process.env.PORT || 10000)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '../dist')
const mimeTypes = { '.css': 'text/css; charset=utf-8', '.gif': 'image/gif', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2' }
const sendJson = (res, status, payload) => { res.writeHead(status, securityHeaders({ contentType: 'application/json', cacheControl: 'no-store' })); res.end(JSON.stringify(payload)) }
async function readJsonBody(req) {
  const limit = maxRequestBytes()
  const declared = Number(req.headers['content-length'] || 0)
  if (declared > limit) throw Object.assign(new Error('Payload excede o limite permitido.'), { status: 413, code: 'REQUEST_TOO_LARGE' })
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > limit) throw Object.assign(new Error('Payload excede o limite permitido.'), { status: 413, code: 'REQUEST_TOO_LARGE' })
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}
async function buildRuntimeEnv() {
  const [openaiKey, googleKey] = await Promise.all([getProviderSecret('openai'), getProviderSecret('google')])
  return { ...process.env, OPENAI_API_KEY: openaiKey || process.env.OPENAI_API_KEY || '', GEMINI_API_KEY: googleKey || process.env.GEMINI_API_KEY || '', IMAGE_PROVIDER: openaiKey ? 'api' : (process.env.IMAGE_PROVIDER || 'mock'), VIDEO_PROVIDER: googleKey ? 'api' : (process.env.VIDEO_PROVIDER || 'mock') }
}
async function readProviderResponse(response) {
  const text = await response.text().catch(() => '')
  if (!text) return { message: '' }
  try { const details = JSON.parse(text); return { message: details?.error?.message || details?.message || '' } } catch { return { message: text.slice(0, 300) } }
}
function providerFailure(id, status, msg = '') {
  if (status === 401) return id === 'openai' ? 'A OpenAI API Key foi rejeitada (401). Verifique se a chave continua ativa.' : 'A chave do Google Gemini foi rejeitada (401). Verifique se a chave continua ativa.'
  if (status === 403) return id === 'openai' ? 'A OpenAI recusou a solicitação (403). Verifique permissões e acesso à API.' : 'O Google Gemini recusou a solicitação (403). Verifique as restrições da chave e o projeto.'
  if (status === 429) return id === 'openai' ? 'A OpenAI respondeu 429. A chave pode estar sem quota ou ter atingido um limite.' : 'O Google Gemini respondeu 429. A chave pode ter atingido o limite de uso.'
  return msg ? `${id === 'openai' ? 'OpenAI' : 'Google Gemini'}: ${msg}` : `O provider respondeu HTTP ${status}.`
}
async function testProvider(id, key) {
  let result
  try {
    result = id === 'openai'
      ? await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' } })
      : id === 'google'
        ? await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key, Accept: 'application/json' } })
        : null
  } catch (error) { return { ok: false, status: 502, message: `Não foi possível alcançar o provider a partir do servidor. ${error.message || ''}`.trim() } }
  if (!result) return { ok: false, status: 400, message: 'Provider não suportado.' }
  if (result.ok) return { ok: true, status: result.status }
  const parsed = await readProviderResponse(result)
  return { ok: false, status: result.status, message: providerFailure(id, result.status, parsed.message) }
}
function safeDistPath(pathname) {
  const decoded = decodeURIComponent(pathname)
  const candidate = path.resolve(distDir, decoded.replace(/^\/+/, ''))
  return candidate === distDir || candidate.startsWith(`${distDir}${path.sep}`) ? candidate : null
}
function serveFrontend(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { error: 'Método não permitido.' })
  const pathname = new URL(req.url, `http://localhost:${port}`).pathname
  const requested = safeDistPath(pathname)
  const index = path.join(distDir, 'index.html')
  const file = requested && fs.existsSync(requested) && fs.statSync(requested).isFile() ? requested : index
  if (!fs.existsSync(index)) return sendJson(res, 503, { error: 'Frontend ainda não foi compilado. Execute npm run build antes de iniciar o servidor.' })
  const ext = path.extname(file).toLowerCase()
  res.writeHead(200, securityHeaders({ contentType: mimeTypes[ext] || 'text/html; charset=utf-8', cacheControl: ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' }))
  if (req.method === 'HEAD') return res.end()
  fs.createReadStream(file).on('error', () => { if (!res.headersSent) res.writeHead(500); res.end() }).pipe(res)
}

const server = http.createServer(async (req, res) => {
  const startedAt = Date.now()
  const url = new URL(req.url, `http://localhost:${port}`)
  const method = req.method
  const originalEnd = res.end.bind(res)
  res.end = (chunk, encoding, callback) => {
    if (!res.__engineeringRecorded) {
      res.__engineeringRecorded = true
      recordEngineeringMetric({ method, path: url.pathname, status: res.statusCode, durationMs: Date.now() - startedAt }).catch(() => {})
    }
    return originalEnd(chunk, encoding, callback)
  }
  const post = p => method === 'POST' && url.pathname === p
  const get = p => method === 'GET' && url.pathname === p
  const isHealth = get('/healthz')
  const isAuthCheck = get('/api/auth/check')
  const isCredits = get('/api/credits')
  const isVideoStatus = method === 'GET' && ['/api/video/status', '/api/video/generate'].includes(url.pathname)
  const isMediaPost = method === 'POST' && ['/api/images/generate', '/api/video/generate'].includes(url.pathname)
  const isProductImport = post('/api/product/import')
  const isDiscovery = post('/api/discovery')
  const isModelAnalysis = post('/api/models/analyze')
  const isCreativePlan = post('/api/creative/plan')
  const isProductAnalysis = post('/api/products/analyze')
  const isProviderList = get('/api/providers')
  const isProviderSave = post('/api/providers')
  const isProviderTest = post('/api/providers/test')
  const isProviderDelete = method === 'DELETE' && url.pathname.startsWith('/api/providers/')
  const isEngineeringMetrics = get('/api/engineering/metrics')
  const isEngineeringAudit = post('/api/engineering/audit')
  const aiRoutes = { '/api/ai/product': 'productResearch', '/api/ai/creative': 'creative', '/api/ai/model': 'model', '/api/ai/quality': 'quality', '/api/ai/copy': 'copy', '/api/ai/video-script': 'videoScript', '/api/ai/performance': 'performance', '/api/ai/copilot': 'copilot', '/api/ai/knowledge': 'knowledge' }
  const aiTask = method === 'POST' ? aiRoutes[url.pathname] : null
  const isApiRoute = isAuthCheck || isCredits || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProductAnalysis || isProviderList || isProviderSave || isProviderTest || isProviderDelete || isEngineeringMetrics || isEngineeringAudit || Boolean(aiTask)

  if (isHealth) return sendJson(res, 200, { ok: true, service: 'achados-em-1-min' })
  if (!isApiRoute) return serveFrontend(req, res)

  const auth = authenticateRequest(req)
  if (!auth.ok) return sendJson(res, auth.status, { ok: false, error: { code: auth.code, message: auth.message, retryable: false } })
  const rate = enforceRateLimit(getClientIp(req), url.pathname)
  if (!rate.ok) return sendJson(res, rate.status, { ok: false, error: { code: rate.code, message: rate.message, retryable: true, retryAfter: rate.retryAfter } })

  try {
    if (isAuthCheck) return sendJson(res, 200, { ok: true, authenticated: true })
    if (isCredits) {
      const userId = url.searchParams.get('userId') || 'anonymous'
      return sendJson(res, 200, { ok: true, ...getAiCredits(userId), catalog: getCreditCatalog() })
    }
    if (isEngineeringMetrics) return sendJson(res, 200, { ok: true, metrics: await getEngineeringMetrics() })
    if (isEngineeringAudit) {
      const body = await readJsonBody(req)
      await recordEngineeringAudit(body?.action || 'unknown', body?.metadata || {})
      return sendJson(res, 201, { ok: true })
    }

    if (isProviderList) return sendJson(res, 200, { ok: true, providers: await listProviderSecrets() })
    if (isProviderSave) {
      const body = await readJsonBody(req)
      const providerId = String(body.providerId || '')
      if (!['openai', 'google'].includes(providerId)) return sendJson(res, 400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } })
      if (!String(body.apiKey || '').trim()) return sendJson(res, 400, { ok: false, error: { code: 'PROVIDER_KEY_MISSING', message: 'API Key ausente.' } })
      await setProviderSecret(providerId, String(body.apiKey).trim())
      await recordEngineeringAudit('provider.save', { provider: providerId })
      return sendJson(res, 200, { ok: true, providerId })
    }
    if (isProviderTest) {
      const body = await readJsonBody(req)
      const providerId = String(body.providerId || '')
      if (!['openai', 'google'].includes(providerId)) return sendJson(res, 400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } })
      const apiKey = String(body.apiKey || await getProviderSecret(providerId) || '').trim()
      if (!apiKey) return sendJson(res, 400, { ok: false, error: { code: 'PROVIDER_KEY_MISSING', message: 'Nenhuma API Key configurada.' } })
      const result = await testProvider(providerId, apiKey)
      await recordEngineeringAudit('provider.test', { provider: providerId, success: result.ok })
      return sendJson(res, result.ok ? 200 : result.status, { ok: result.ok, providerId, error: result.ok ? undefined : { code: 'PROVIDER_AUTH_ERROR', message: result.message } })
    }
    if (isProviderDelete) {
      const providerId = decodeURIComponent(url.pathname.split('/').pop() || '')
      if (!['openai', 'google'].includes(providerId)) return sendJson(res, 400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } })
      await deleteProviderSecret(providerId)
      await recordEngineeringAudit('provider.delete', { provider: providerId })
      return sendJson(res, 200, { ok: true, providerId })
    }

    const runtimeEnv = await buildRuntimeEnv()
    if (aiTask) {
      const body = await readJsonBody(req)
      const result = await runRoutedAi({ task: aiTask, complexity: body?.complexity || 'medium', userId: body?.userId || 'anonymous', body })
      const payloadKey = { productResearch: 'intelligence', creative: 'plan', model: 'selection', quality: 'quality', copy: 'copy', videoScript: 'script', performance: 'analysis', copilot: 'copilot', knowledge: 'knowledge' }[aiTask]
      return sendJson(res, 200, { ok: true, [payloadKey]: result })
    }

    if (isCreativePlan) {
      const body = await readJsonBody(req)
      const result = await runRoutedAi({ task: 'creative', complexity: body?.complexity || 'medium', userId: body?.userId || 'anonymous', body })
      return sendJson(res, 200, { ok: true, plan: result })
    }
    if (isModelAnalysis) {
      const body = await readJsonBody(req)
      const result = await runRoutedAi({ task: 'model', complexity: body?.complexity || 'medium', userId: body?.userId || 'anonymous', body: { ...body, models: body?.models || body?.images || [] } })
      return sendJson(res, 200, { ok: true, selection: result })
    }
    if (isProductAnalysis) {
      const body = await readJsonBody(req)
      const result = await runRoutedAi({ task: 'productResearch', complexity: body?.complexity || 'medium', userId: body?.userId || 'anonymous', body })
      return sendJson(res, 200, { ok: true, intelligence: result })
    }

    if (isVideoStatus) {
      const interactionId = url.searchParams.get('interactionId')
      const result = await handleVideoStatus(interactionId, runtimeEnv)
      if (interactionId && result?.payload?.status === 'COMPLETED') commitCreditReservation(interactionId)
      if (interactionId && result?.payload?.status === 'FAILED') refundCreditReservation(interactionId)
      return sendJson(res, result.status, result.payload)
    }

    const body = await readJsonBody(req)
    if (isDiscovery) return sendJson(res, 200, await discoverPublicProducts({ query: body?.query, sources: body?.sources, category: body?.category, limit: body?.limit }))
    if (isProductImport) {
      if (!body.url) return sendJson(res, 400, { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } })
      if (!assertSafeExternalUrl(body.url)) return sendJson(res, 400, { ok: false, error: { code: 'UNSAFE_PRODUCT_URL', message: 'A URL informada não é permitida para importação.', provider: 'product-import', retryable: false } })
      const imported = await extractTikTokProductEnhanced(body.url)
      return sendJson(res, imported.ok ? 200 : 400, imported)
    }

    if (url.pathname === '/api/images/generate') {
      const result = await runIdempotentMedia(req, 'image', async () => {
        const concepts = Array.isArray(body?.concepts) ? body.concepts : []
        const reservation = reserveMediaCredits(body?.userId || 'anonymous', 'image', { quantity: concepts.length || 1 })
        try {
          let imageResult = await handleImageGeneration(body, runtimeEnv)
          const failedWithReference = imageResult?.status >= 500 && concepts.some(c => c?.productImage || (Array.isArray(c?.modelReferences) && c.modelReferences.length))
          if (failedWithReference) {
            const retryBody = {
              ...body,
              concepts: concepts.map(c => ({ ...c, productImage: null, modelReferences: [], prompt: `${String(c.prompt || '').slice(0, 8200)}\n\nGere a imagem mantendo com máxima fidelidade os detalhes descritos do produto e da modelo, mas sem depender de arquivo de referência.`.slice(0, 9000) }))
            }
            const retry = await handleImageGeneration(retryBody, runtimeEnv)
            if (retry?.status < 500) imageResult = retry
          }
          if (imageResult?.status >= 200 && imageResult?.status < 300) commitCreditReservation(reservation.reservationId)
          else refundCreditReservation(reservation.reservationId)
          return imageResult
        } catch (error) {
          refundCreditReservation(reservation.reservationId)
          throw error
        }
      })
      return sendJson(res, result.status, result.payload)
    }

    const result = await runIdempotentMedia(req, 'video', async () => {
      const reservation = reserveMediaCredits(body?.userId || 'anonymous', 'video', { durationSeconds: body?.durationSeconds || body?.duration || 8, voice: Boolean(body?.voice || body?.voiceEnabled) })
      try {
        const videoResult = await handleVideoGeneration(body, runtimeEnv)
        if (videoResult?.status === 200) commitCreditReservation(reservation.reservationId)
        else if (videoResult?.status === 202 && videoResult?.payload?.interactionId) linkCreditReservation(reservation.reservationId, videoResult.payload.interactionId)
        else refundCreditReservation(reservation.reservationId)
        return videoResult
      } catch (error) {
        refundCreditReservation(reservation.reservationId)
        throw error
      }
    })
    return sendJson(res, result.status, result.payload)
  } catch (error) {
    return sendJson(res, error.status || 500, { ok: false, error: { code: error.code || 'MEDIA_ENDPOINT_ERROR', message: error.message || 'Erro ao processar mídia.', provider: 'media-endpoint', retryable: error.status !== 400 } })
  }
})

server.listen(port, '0.0.0.0', () => console.log(`Achados em 1 Min running on 0.0.0.0:${port}`))
