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
import { analyzeProductIntelligence, buildAiCreativePlan, selectBestModel, evaluateVisualQuality, generateContentCopy, buildVideoScript, analyzePerformance, runCopilot, runKnowledgeSearch } from './aiBrain.js'
import { getEngineeringMetrics, recordEngineeringAudit, recordEngineeringMetric } from './engineeringStore.js'

const port = Number(process.env.PORT || 10000)
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const distDir = path.resolve(__dirname, '../dist')
const mimeTypes = { '.css': 'text/css; charset=utf-8', '.gif': 'image/gif', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2' }

function sendJson(response, status, payload) { response.writeHead(status, securityHeaders({ contentType: 'application/json', cacheControl: 'no-store' })); response.end(JSON.stringify(payload)) }

async function readJsonBody(request) {
  const limit = maxRequestBytes()
  const declared = Number(request.headers['content-length'] || 0)
  if (declared > limit) { const error = new Error('Payload excede o limite permitido.'); error.status = 413; error.code = 'REQUEST_TOO_LARGE'; throw error }
  const chunks = []; let total = 0
  for await (const chunk of request) { total += chunk.length; if (total > limit) { const error = new Error('Payload excede o limite permitido.'); error.status = 413; error.code = 'REQUEST_TOO_LARGE'; throw error } chunks.push(chunk) }
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

async function buildRuntimeEnv() {
  const [openaiKey, googleKey] = await Promise.all([getProviderSecret('openai'), getProviderSecret('google')])
  return { ...process.env, OPENAI_API_KEY: openaiKey || process.env.OPENAI_API_KEY || '', GEMINI_API_KEY: googleKey || process.env.GEMINI_API_KEY || '', IMAGE_PROVIDER: openaiKey ? 'api' : (process.env.IMAGE_PROVIDER || 'mock'), VIDEO_PROVIDER: googleKey ? 'api' : (process.env.VIDEO_PROVIDER || 'mock') }
}

async function readProviderResponse(response) { const text = await response.text().catch(() => ''); if (!text) return { message: '', details: null }; try { const details = JSON.parse(text); return { message: details?.error?.message || details?.message || '', details } } catch { return { message: text.slice(0, 300), details: null } } }
function providerFailure(providerId, status, providerMessage = '') { if (status === 401) return providerId === 'openai' ? 'A OpenAI API Key foi rejeitada (401). Verifique se a chave foi criada no projeto correto e se continua ativa.' : 'A chave do Google Gemini foi rejeitada (401). Verifique se a chave continua ativa.'; if (status === 403) return providerId === 'openai' ? 'A OpenAI recusou a solicitação (403). Verifique permissões e acesso à API.' : 'O Google Gemini recusou a solicitação (403). Verifique as restrições da chave e o projeto.'; if (status === 429) return providerId === 'openai' ? 'A OpenAI respondeu 429. A chave pode estar sem quota ou ter atingido um limite.' : 'O Google Gemini respondeu 429. A chave pode ter atingido o limite de uso.'; if (providerMessage) return `${providerId === 'openai' ? 'OpenAI' : 'Google Gemini'}: ${providerMessage}`; return `O provider respondeu HTTP ${status}.` }

async function testProvider(providerId, apiKey) {
  let result
  try { if (providerId === 'openai') result = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' } }); else if (providerId === 'google') result = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': apiKey, Accept: 'application/json' } }); else return { ok: false, status: 400, message: 'Provider não suportado.' } } catch (error) { return { ok: false, status: 502, message: `Não foi possível alcançar o provider a partir do servidor. ${error.message || ''}`.trim() } }
  if (result.ok) return { ok: true, status: result.status }
  const parsed = await readProviderResponse(result); return { ok: false, status: result.status, message: providerFailure(providerId, result.status, parsed.message) }
}

function safeDistPath(pathname) { const decoded = decodeURIComponent(pathname); const relativePath = decoded.replace(/^\/+/, ''); const candidate = path.resolve(distDir, relativePath); return candidate === distDir || candidate.startsWith(`${distDir}${path.sep}`) ? candidate : null }
function sendFile(response, filePath) { const extension = path.extname(filePath).toLowerCase(); response.writeHead(200, securityHeaders({ contentType: mimeTypes[extension] || 'application/octet-stream', cacheControl: extension === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' })); fs.createReadStream(filePath).on('error', () => { if (!response.headersSent) response.writeHead(500); response.end() }).pipe(response) }
function serveFrontend(request, response) { if (request.method !== 'GET' && request.method !== 'HEAD') return sendJson(response, 405, { error: 'Método não permitido.' }); const pathname = new URL(request.url, `http://localhost:${port}`).pathname; const requestedPath = safeDistPath(pathname); const indexPath = path.join(distDir, 'index.html'); const filePath = requestedPath && fs.existsSync(requestedPath) && fs.statSync(requestedPath).isFile() ? requestedPath : indexPath; if (!fs.existsSync(indexPath)) return sendJson(response, 503, { error: 'Frontend ainda não foi compilado. Execute npm run build antes de iniciar o servidor.' }); if (request.method === 'HEAD') { response.writeHead(200, securityHeaders({ contentType: mimeTypes[path.extname(filePath).toLowerCase()] || 'text/html; charset=utf-8', cacheControl: path.extname(filePath).toLowerCase() === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' })); return response.end() } return sendFile(response, filePath) }

const server = http.createServer(async (request, response) => {
  const startedAt = Date.now()
  const originalEnd = response.end.bind(response)
  response.end = (chunk, encoding, callback) => { if (!response.__engineeringRecorded) { response.__engineeringRecorded = true; recordEngineeringMetric({ method: request.method, path: new URL(request.url, `http://localhost:${port}`).pathname, status: response.statusCode, durationMs: Date.now() - startedAt }).catch(() => {}) } return originalEnd(chunk, encoding, callback) }
  const url = new URL(request.url, `http://localhost:${port}`)
  const isHealth = request.method === 'GET' && url.pathname === '/healthz'
  const isAuthCheck = request.method === 'GET' && url.pathname === '/api/auth/check'
  const isVideoStatus = request.method === 'GET' && (url.pathname === '/api/video/status' || url.pathname === '/api/video/generate')
  const isMediaPost = request.method === 'POST' && ['/api/images/generate', '/api/video/generate'].includes(url.pathname)
  const isProductImport = request.method === 'POST' && url.pathname === '/api/product/import'
  const isDiscovery = request.method === 'POST' && url.pathname === '/api/discovery'
  const isModelAnalysis = request.method === 'POST' && url.pathname === '/api/models/analyze'
  const isCreativePlan = request.method === 'POST' && url.pathname === '/api/creative/plan'
  const isProductAnalysis = request.method === 'POST' && url.pathname === '/api/products/analyze'
  const isProviderList = request.method === 'GET' && url.pathname === '/api/providers'
  const isProviderSave = request.method === 'POST' && url.pathname === '/api/providers'
  const isProviderTest = request.method === 'POST' && url.pathname === '/api/providers/test'
  const isProviderDelete = request.method === 'DELETE' && url.pathname.startsWith('/api/providers/')
  const isEngineeringMetrics = request.method === 'GET' && url.pathname === '/api/engineering/metrics'
  const isEngineeringAudit = request.method === 'POST' && url.pathname === '/api/engineering/audit'
  const isAiProduct = request.method === 'POST' && url.pathname === '/api/ai/product'
  const isAiCreative = request.method === 'POST' && url.pathname === '/api/ai/creative'
  const isAiModel = request.method === 'POST' && url.pathname === '/api/ai/model'
  const isAiQuality = request.method === 'POST' && url.pathname === '/api/ai/quality'
  const isAiCopy = request.method === 'POST' && url.pathname === '/api/ai/copy'
  const isAiVideoScript = request.method === 'POST' && url.pathname === '/api/ai/video-script'
  const isAiPerformance = request.method === 'POST' && url.pathname === '/api/ai/performance'
  const isAiCopilot = request.method === 'POST' && url.pathname === '/api/ai/copilot'
  const isAiKnowledge = request.method === 'POST' && url.pathname === '/api/ai/knowledge'
  const isApiRoute = isAuthCheck || isVideoStatus || isMediaPost || isProductImport || isDiscovery || isModelAnalysis || isCreativePlan || isProductAnalysis || isProviderList || isProviderSave || isProviderTest || isProviderDelete || isEngineeringMetrics || isEngineeringAudit || isAiProduct || isAiCreative || isAiModel || isAiQuality || isAiCopy || isAiVideoScript || isAiPerformance || isAiCopilot || isAiKnowledge
  if (isHealth) return sendJson(response, 200, { ok: true, service: 'achados-em-1-min' })
  if (!isApiRoute) return serveFrontend(request, response)
  const auth = authenticateRequest(request)
  if (!auth.ok) return sendJson(response, auth.status, { ok: false, error: { code: auth.code, message: auth.message, retryable: false } })
  const rate = enforceRateLimit(getClientIp(request), url.pathname)
  if (!rate.ok) return sendJson(response, rate.status, { ok: false, error: { code: rate.code, message: rate.message, retryable: true, retryAfter: rate.retryAfter } })
  try {
    if (isAuthCheck) return sendJson(response, 200, { ok: true, authenticated: true })
    if (isEngineeringMetrics) return sendJson(response, 200, { ok: true, metrics: await getEngineeringMetrics() })
    if (isEngineeringAudit) { const body = await readJsonBody(request); await recordEngineeringAudit(body?.action || 'unknown', body?.metadata || {}); return sendJson(response, 201, { ok: true }) }
    if (isProviderList) return sendJson(response, 200, { ok: true, providers: await listProviderSecrets() })
    if (isProviderSave) { const body = await readJsonBody(request); const providerId = String(body.providerId || ''); if (!['openai', 'google'].includes(providerId)) return sendJson(response, 400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } }); if (!String(body.apiKey || '').trim()) return sendJson(response, 400, { ok: false, error: { code: 'PROVIDER_KEY_MISSING', message: 'API Key ausente.' } }); await setProviderSecret(providerId, String(body.apiKey).trim()); await recordEngineeringAudit('provider.save', { provider: providerId }); return sendJson(response, 200, { ok: true, providerId }) }
    if (isProviderTest) { const body = await readJsonBody(request); const providerId = String(body.providerId || ''); if (!['openai', 'google'].includes(providerId)) return sendJson(response, 400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } }); const apiKey = String(body.apiKey || await getProviderSecret(providerId) || '').trim(); if (!apiKey) return sendJson(response, 400, { ok: false, error: { code: 'PROVIDER_KEY_MISSING', message: 'Nenhuma API Key configurada.' } }); const result = await testProvider(providerId, apiKey); await recordEngineeringAudit('provider.test', { provider: providerId, success: result.ok }); return sendJson(response, result.ok ? 200 : result.status, { ok: result.ok, providerId, error: result.ok ? undefined : { code: 'PROVIDER_AUTH_ERROR', message: result.message } }) }
    if (isProviderDelete) { const providerId = decodeURIComponent(url.pathname.split('/').pop() || ''); if (!['openai', 'google'].includes(providerId)) return sendJson(response, 400, { ok: false, error: { code: 'UNSUPPORTED_PROVIDER', message: 'Provider não suportado.' } }); await deleteProviderSecret(providerId); await recordEngineeringAudit('provider.delete', { provider: providerId }); return sendJson(response, 200, { ok: true, providerId }) }
    const runtimeEnv = await buildRuntimeEnv()
    if (isAiProduct || isAiCreative || isAiModel || isAiQuality || isAiCopy || isAiVideoScript || isAiPerformance || isAiCopilot || isAiKnowledge) {
      const body = await readJsonBody(request)
      if (isAiProduct) { const result = await analyzeProductIntelligence({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, query: body?.query || '' }); return sendJson(response, 200, { ok: true, intelligence: result }) }
      if (isAiCreative) { const result = await buildAiCreativePlan({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, model: body?.model || {}, objective: body?.objective || 'Vender', localPlan: body?.localPlan || {} }); return sendJson(response, 200, { ok: true, plan: result }) }
      if (isAiModel) { const result = await selectBestModel({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, models: Array.isArray(body?.models) ? body.models : [], objective: body?.objective || 'Vender' }); return sendJson(response, 200, { ok: true, selection: result }) }
      if (isAiQuality) { const result = await evaluateVisualQuality({ apiKey: runtimeEnv.OPENAI_API_KEY, image: body?.image || '', product: body?.product || {}, model: body?.model || {}, plan: body?.plan || {} }); return sendJson(response, 200, { ok: true, quality: result }) }
      if (isAiCopy) { const result = await generateContentCopy({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, plan: body?.plan || {}, performance: body?.performance || null }); return sendJson(response, 200, { ok: true, copy: result }) }
      if (isAiVideoScript) { const result = await buildVideoScript({ apiKey: runtimeEnv.OPENAI_API_KEY, product: body?.product || {}, plan: body?.plan || {}, copy: body?.copy || null }); return sendJson(response, 200, { ok: true, script: result }) }
      if (isAiPerformance) { const result = await analyzePerformance({ apiKey: runtimeEnv.OPENAI_API_KEY, results: body?.results || [], contents: body?.contents || [] }); return sendJson(response, 200, { ok: true, analysis: result }) }
      if (isAiCopilot) { const result = await runCopilot({ apiKey: runtimeEnv.OPENAI_API_KEY, message: body?.message || '', context: body?.context || {}, knowledge: body?.knowledge || null }); return sendJson(response, 200, { ok: true, copilot: result }) }
      const result = await runKnowledgeSearch({ apiKey: runtimeEnv.OPENAI_API_KEY, query: body?.query || '' }); return sendJson(response, 200, { ok: true, knowledge: result })
    }
    if (isCreativePlan) { const body = await readJsonBody(request); const result = await generateCreativePlan({ product: body?.product, model: body?.model, objective: body?.objective || 'Vender', localPlan: body?.localPlan || {}, apiKey: runtimeEnv.OPENAI_API_KEY, textModel: runtimeEnv.OPENAI_TEXT_MODEL }); return sendJson(response, 200, { ok: true, plan: result }) }
    if (isModelAnalysis) { const body = await readJsonBody(request); const result = await analyzeModelReferences({ images: body?.images, apiKey: runtimeEnv.OPENAI_API_KEY }); return sendJson(response, result.status, result) }
    if (isProductAnalysis) { const body = await readJsonBody(request); const ai = await analyzeProductWithOpenAI(body?.product || {}, body?.query || body?.product?.name || 'produto'); if (!ai) return sendJson(response, 503, { ok: false, error: { code: 'PRODUCT_AI_UNAVAILABLE', message: 'A análise por IA não está disponível no momento.', retryable: true } }); const product = mergeAiProduct(body?.product || {}, ai); return sendJson(response, 200, { ok: true, product }) }
    if (isVideoStatus) { const interactionId = url.searchParams.get('interactionId'); const result = await handleVideoStatus(interactionId, runtimeEnv); return sendJson(response, result.status, result.payload) }
    const body = await readJsonBody(request)
    if (isDiscovery) { const result = await discoverPublicProducts({ query: body?.query, sources: body?.sources, category: body?.category, limit: body?.limit }); return sendJson(response, 200, result) }
    if (isProductImport) { if (!body.url) return sendJson(response, 400, { ok: false, error: { code: 'PRODUCT_URL_REQUIRED', message: 'Cole o link do produto para importar.', provider: 'product-import', retryable: false } }); if (!assertSafeExternalUrl(body.url)) return sendJson(response, 400, { ok: false, error: { code: 'UNSAFE_PRODUCT_URL', message: 'A URL informada não é permitida para importação.', provider: 'product-import', retryable: false } }); const result = await extractTikTokProductEnhanced(body.url); return sendJson(response, result.ok ? 200 : 400, result) }
    if (url.pathname === '/api/images/generate') { const result = await runIdempotentMedia(request, 'image', async () => { let imageResult = await handleImageGeneration(body, runtimeEnv); const failedWithReference = imageResult?.status >= 500 && Array.isArray(body?.concepts) && body.concepts.some(concept => concept?.productImage || (Array.isArray(concept?.modelReferences) && concept.modelReferences.length)); if (failedWithReference) { const retryBody = { ...body, concepts: body.concepts.map(concept => ({ ...concept, productImage: null, modelReferences: [], prompt: `${String(concept.prompt || '').slice(0, 8200)}\n\nGere a imagem mantendo com máxima fidelidade os detalhes descritos do produto e da modelo, mas sem depender de arquivo de referência.`.slice(0, 9000) })) }; const retry = await handleImageGeneration(retryBody, runtimeEnv); if (retry?.status < 500) imageResult = retry } return imageResult }); return sendJson(response, result.status, result.payload) }
    const result = await runIdempotentMedia(request, 'video', () => handleVideoGeneration(body, runtimeEnv))
    return sendJson(response, result.status, result.payload)
  } catch (error) { return sendJson(response, error.status || 500, { ok: false, error: { code: error.code || 'MEDIA_ENDPOINT_ERROR', message: error.message || 'Erro ao processar mídia.', provider: 'media-endpoint', retryable: error.status !== 400 } }) }
})

server.listen(port, '0.0.0.0', () => console.log(`Achados em 1 Min running on 0.0.0.0:${port}`))
