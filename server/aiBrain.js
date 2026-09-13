import { getProviderSecret } from './providerSecrets.js'
import { analyzeProductWithGemini, generateContentWithGemini } from './geminiProvider.js'
import { recordAiUsage } from './aiCostCenter.js'

const DEFAULT_TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || 'gpt-5.6-luna'
const VECTOR_STORE_ID = process.env.OPENAI_VECTOR_STORE_ID || ''

const TASK_MODELS = {
  productResearch: process.env.OPENAI_PRODUCT_SEARCH_MODEL || DEFAULT_TEXT_MODEL,
  creative: process.env.OPENAI_CREATIVE_MODEL || DEFAULT_TEXT_MODEL,
  copilot: process.env.OPENAI_COPILOT_MODEL || DEFAULT_TEXT_MODEL,
  quality: process.env.OPENAI_QUALITY_MODEL || DEFAULT_TEXT_MODEL,
  performance: process.env.OPENAI_PERFORMANCE_MODEL || DEFAULT_TEXT_MODEL,
}

function compact(value, max = 12000) {
  try {
    const text = typeof value === 'string' ? value : JSON.stringify(value)
    return text.length > max ? `${text.slice(0, max)}…` : text
  } catch { return '' }
}

function clamp(value, min = 0, max = 100) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? Math.max(min, Math.min(max, Math.round(numeric))) : min
}

function cleanJson(text) {
  if (!text) return null
  try { return JSON.parse(text) } catch {
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) return null
    try { return JSON.parse(match[0]) } catch { return null }
  }
}

function normalizeUsage(usage = {}) {
  const inputTokens = Number(usage?.input_tokens || usage?.prompt_tokens || 0)
  const outputTokens = Number(usage?.output_tokens || usage?.completion_tokens || 0)
  return {
    inputTokens,
    outputTokens,
    totalTokens: Number(usage?.total_tokens || inputTokens + outputTokens),
    cachedInputTokens: Number(usage?.input_tokens_details?.cached_tokens || usage?.prompt_tokens_details?.cached_tokens || 0),
  }
}

async function openaiResponses({ apiKey, model, instructions, input, schema, tools = [], maxOutputTokens = 2400 }) {
  if (!apiKey) throw Object.assign(new Error('OPENAI_API_KEY não configurada.'), { code: 'OPENAI_KEY_MISSING', status: 503 })
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, instructions, input, ...(tools.length ? { tools } : {}), max_output_tokens: maxOutputTokens, text: { format: { type: 'json_schema', name: schema.name, strict: true, schema: schema.schema } } }),
  })
  const requestId = response.headers.get('x-request-id') || ''
  const raw = await response.text().catch(() => '')
  const payload = (() => { try { return raw ? JSON.parse(raw) : null } catch { return null } })()
  if (!response.ok) throw Object.assign(new Error(payload?.error?.message || `OpenAI respondeu HTTP ${response.status}.`), { status: response.status, code: 'OPENAI_API_ERROR', requestId })
  const outputText = payload?.output_text || payload?.output?.flatMap(item => item?.content || []).map(item => item?.text || '').filter(Boolean).join('') || ''
  const parsed = cleanJson(outputText)
  if (!parsed) throw Object.assign(new Error('A OpenAI retornou uma resposta sem JSON estruturado válido.'), { status: 502, code: 'OPENAI_INVALID_OUTPUT', requestId })
  return { data: parsed, requestId, model, usage: normalizeUsage(payload?.usage) }
}

const productSchema = { name: 'product_intelligence', schema: { type: 'object', additionalProperties: false, properties: { verdict: { type: 'string', enum: ['strong','test','weak'] }, score: { type: 'number' }, trend: { type: 'number' }, commercialPotential: { type: 'number' }, demonstrability: { type: 'number' }, videoPotential: { type: 'number' }, differentiation: { type: 'number' }, saturation: { type: 'number' }, audience: { type: 'string' }, problem: { type: 'string' }, benefits: { type: 'array', items: { type: 'string' } }, demonstrations: { type: 'array', items: { type: 'string' } }, useMoments: { type: 'array', items: { type: 'string' } }, winningAngle: { type: 'string' }, hook: { type: 'string' }, rationale: { type: 'string' }, confidence: { type: 'number' } }, required: ['verdict','score','trend','commercialPotential','demonstrability','videoPotential','differentiation','saturation','audience','problem','benefits','demonstrations','useMoments','winningAngle','hook','rationale','confidence'] } }
const creativeSchema = { name: 'creative_director', schema: { type: 'object', additionalProperties: false, properties: { formatId: { type: 'string' }, sceneCount: { type: 'number' }, audio: { type: 'string', enum: ['speech','silent'] }, budget: { type: 'string', enum: ['economy','balanced','quality'] }, hook: { type: 'string' }, cta: { type: 'string' }, rationale: { type: 'string' }, environment: { type: 'string' }, action: { type: 'string' }, visualApproach: { type: 'string' }, confidence: { type: 'number' }, scenes: { type: 'array', items: { type: 'string' } } }, required: ['formatId','sceneCount','audio','budget','hook','cta','rationale','environment','action','visualApproach','confidence','scenes'] } }
const modelSchema = { name: 'model_selector', schema: { type: 'object', additionalProperties: false, properties: { selectedModelId: { type: 'string' }, reason: { type: 'string' }, confidence: { type: 'number' }, referenceRules: { type: 'array', items: { type: 'string' } } }, required: ['selectedModelId','reason','confidence','referenceRules'] } }
const qualitySchema = { name: 'visual_quality_gate', schema: { type: 'object', additionalProperties: false, properties: { approved: { type: 'boolean' }, score: { type: 'number' }, identityFidelity: { type: 'number' }, productFidelity: { type: 'number' }, composition: { type: 'number' }, commercialClarity: { type: 'number' }, issues: { type: 'array', items: { type: 'string' } }, fixes: { type: 'array', items: { type: 'string' } }, rationale: { type: 'string' } }, required: ['approved','score','identityFidelity','productFidelity','composition','commercialClarity','issues','fixes','rationale'] } }
const copySchema = { name: 'content_copy', schema: { type: 'object', additionalProperties: false, properties: { title: { type: 'string' }, caption: { type: 'string' }, hook: { type: 'string' }, cta: { type: 'string' }, hashtags: { type: 'array', items: { type: 'string' } }, keywords: { type: 'array', items: { type: 'string' } } }, required: ['title','caption','hook','cta','hashtags','keywords'] } }
const performanceSchema = { name: 'performance_analysis', schema: { type: 'object', additionalProperties: false, properties: { diagnosis: { type: 'string' }, winners: { type: 'array', items: { type: 'string' } }, losses: { type: 'array', items: { type: 'string' } }, nextTests: { type: 'array', items: { type: 'string' } }, learning: { type: 'array', items: { type: 'string' } }, priority: { type: 'string', enum: ['high','medium','low'] } }, required: ['diagnosis','winners','losses','nextTests','learning','priority'] } }
const copilotSchema = { name: 'copilot_response', schema: { type: 'object', additionalProperties: false, properties: { answer: { type: 'string' }, actions: { type: 'array', items: { type: 'string' } }, warnings: { type: 'array', items: { type: 'string' } }, confidence: { type: 'number' } }, required: ['answer','actions','warnings','confidence'] } }

function webSearchTool(domains = []) { return { type: 'web_search', ...(domains.length ? { filters: { allowed_domains: domains } } : {}) } }
export function selectAiModel(task, complexity = 'medium') { const explicit = TASK_MODELS[task]; if (explicit) return explicit; if (complexity === 'high') return process.env.OPENAI_REASONING_MODEL || 'gpt-5.6-terra'; return DEFAULT_TEXT_MODEL }

function withUsage(result, data, extra = {}) {
  const provider = extra.provider || 'openai'
  recordAiUsage({ task: extra.task || 'ai', provider, model: result.model || '', usage: result.usage || {}, result: 'success', metadata: { requestId: result.requestId || '' } })
  return { ...data, ...extra, source: provider, usage: result.usage, requestId: result.requestId, model: result.model }
}

export async function analyzeProductIntelligence({ apiKey, product, query = '' }) {
  const geminiKey = await getProviderSecret('google')
  if (geminiKey) {
    try {
      const result = await analyzeProductWithGemini({ apiKey: geminiKey, product, query })
      const data = result.data || {}
      return { ...data, demonstrability: clamp(data.demonstrability), videoPotential: clamp(data.videoPotential), differentiation: clamp(data.differentiation), saturation: clamp(data.saturation), score: clamp(data.score), trend: clamp(data.trend), commercialPotential: clamp(data.commercialPotential), confidence: clamp(data.confidence), source: 'gemini', usage: result.usage, requestId: result.requestId, model: result.model }
    } catch (error) {
      if (!apiKey) throw error
    }
  }
  const result = await openaiResponses({ apiKey, model: selectAiModel('productResearch'), instructions: 'Você é o analista de produto do Achados em 1 Min. Pesquise quando necessário, não invente preço, vendas, avaliações ou disponibilidade. Separe fatos encontrados de inferências. Avalie potencial real para conteúdo vertical e afiliado.', input: `Produto: ${compact(product)}\nBusca original: ${query}`, tools: [webSearchTool(['tiktok.com','shop.tiktok.com','shopee.com.br','mercadolivre.com.br','mercadolivre.com'])], schema: productSchema })
  return withUsage(result, { ...result.data, score: clamp(result.data.score), trend: clamp(result.data.trend), commercialPotential: clamp(result.data.commercialPotential), demonstrability: clamp(result.data.demonstrability), videoPotential: clamp(result.data.videoPotential), differentiation: clamp(result.data.differentiation), saturation: clamp(result.data.saturation), confidence: clamp(result.data.confidence) }, { task: 'productResearch' })
}

export async function buildAiCreativePlan({ apiKey, product, model, objective = 'Vender', localPlan = {} }) {
  const result = await openaiResponses({ apiKey, model: selectAiModel('creative'), instructions: 'Você é o Creative Director do Achados em 1 Min. Construa uma estratégia curta, filmável e comercial para vídeo vertical. Preserve identidade e características verificadas do produto/modelo, mas varie cena, roupa, pose, luz e enquadramento quando isso for criativamente apropriado. Não prometa resultados.', input: `Objetivo: ${objective}\nProduto: ${compact(product)}\nModelo: ${compact(model)}\nPlano local: ${compact(localPlan)}`, schema: creativeSchema })
  return withUsage(result, result.data, { task: 'creative' })
}

export async function selectBestModel({ apiKey, product, models = [], objective = 'Vender' }) {
  if (!models.length) return { selectedModelId: '', reason: 'Nenhum modelo disponível.', confidence: 0, referenceRules: [] }
  const result = await openaiResponses({ apiKey, model: selectAiModel('creative'), instructions: 'Selecione o modelo mais adequado para o produto e objetivo. Use apenas IDs fornecidos. Considere adequação visual, naturalidade para UGC, coerência com produto e variedade criativa.', input: `Objetivo: ${objective}\nProduto: ${compact(product)}\nModelos disponíveis: ${compact(models, 18000)}`, schema: modelSchema })
  const allowed = new Set(models.map(item => String(item.id)))
  return withUsage(result, { ...result.data, selectedModelId: allowed.has(result.data.selectedModelId) ? result.data.selectedModelId : String(models[0].id), confidence: clamp(result.data.confidence) }, { task: 'model' })
}

export async function evaluateVisualQuality({ apiKey, image, product, model, plan }) {
  const result = await openaiResponses({ apiKey, model: selectAiModel('quality'), instructions: 'Você é o Quality Gate visual. Avalie se uma imagem está pronta para uso comercial. Seja conservador com identidade, produto e legibilidade. Não avalie a pessoa por atributos corporais; avalie apenas consistência visual, identidade, produto e composição.', input: [{ role: 'user', content: [{ type: 'input_text', text: `Produto: ${compact(product)}\nModelo: ${compact(model)}\nPlano: ${compact(plan)}\nAvalie a imagem.` }, { type: 'input_image', image_url: image }] }], schema: qualitySchema })
  return withUsage(result, { ...result.data, score: clamp(result.data.score), identityFidelity: clamp(result.data.identityFidelity), productFidelity: clamp(result.data.productFidelity), composition: clamp(result.data.composition), commercialClarity: clamp(result.data.commercialClarity) }, { task: 'quality' })
}

export async function generateContentCopy({ apiKey, product, plan, performance = null }) {
  const geminiKey = await getProviderSecret('google')
  if (geminiKey) {
    try {
      const result = await generateContentWithGemini({ apiKey: geminiKey, product, plan, performance })
      return { ...result.data, source: 'gemini', usage: result.usage, requestId: result.requestId, model: result.model }
    } catch (error) { if (!apiKey) throw error }
  }
  const result = await openaiResponses({ apiKey, model: selectAiModel('creative'), instructions: 'Crie copy curta, natural e comercial em português do Brasil para conteúdo vertical. Não invente fatos sobre o produto. Evite promessas absolutas.', input: `Produto: ${compact(product)}\nPlano: ${compact(plan)}\nAprendizados anteriores: ${compact(performance)}`, schema: copySchema })
  return withUsage(result, result.data, { task: 'creative' })
}

export async function buildVideoScript({ apiKey, product, plan, copy = null }) {
  const result = await openaiResponses({ apiKey, model: selectAiModel('creative'), instructions: 'Transforme a estratégia em um roteiro de vídeo vertical objetivo. Cada cena deve ser filmável/gerável e manter continuidade do produto. Não invente características técnicas.', input: `Produto: ${compact(product)}\nPlano: ${compact(plan)}\nCopy: ${compact(copy)}`, schema: { name: 'video_script', schema: { type: 'object', additionalProperties: false, properties: { opening: { type: 'string' }, scenes: { type: 'array', items: { type: 'string' } }, narration: { type: 'string' }, onScreenText: { type: 'array', items: { type: 'string' } }, cta: { type: 'string' } }, required: ['opening','scenes','narration','onScreenText','cta'] } } })
  return withUsage(result, result.data, { task: 'videoScript' })
}

export async function analyzePerformance({ apiKey, results = [], contents = [] }) {
  const result = await openaiResponses({ apiKey, model: selectAiModel('performance'), instructions: 'Você é o analista de performance do Achados em 1 Min. Encontre padrões úteis para melhorar produto, hook, formato, copy e produção. Não trate correlação como causalidade.', input: `Resultados: ${compact(results, 18000)}\nConteúdos: ${compact(contents, 18000)}`, schema: performanceSchema })
  return withUsage(result, result.data, { task: 'performance' })
}

export async function runCopilot({ apiKey, message, context = {}, knowledge = null }) {
  const tools = VECTOR_STORE_ID ? [{ type: 'file_search', vector_store_ids: [VECTOR_STORE_ID] }] : []
  const result = await openaiResponses({ apiKey, model: selectAiModel('copilot', 'high'), instructions: 'Você é o copiloto operacional do Achados em 1 Min. Responda em português do Brasil, seja direto e transforme dúvidas em próximos passos acionáveis. Nunca invente dados ausentes. Se houver conflito entre contexto e conhecimento recuperado, sinalize a incerteza.', input: `Pergunta: ${message}\nContexto atual: ${compact(context, 18000)}\nConhecimento adicional: ${compact(knowledge, 12000)}`, tools, schema: copilotSchema, maxOutputTokens: 1800 })
  return withUsage(result, result.data, { task: 'copilot', knowledgeEnabled: Boolean(VECTOR_STORE_ID) })
}

export async function runKnowledgeSearch({ apiKey, query }) {
  if (!VECTOR_STORE_ID) return { enabled: false, results: [], message: 'OPENAI_VECTOR_STORE_ID não configurado.' }
  const response = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: selectAiModel('copilot'), input: query, tools: [{ type: 'file_search', vector_store_ids: [VECTOR_STORE_ID] }], max_output_tokens: 1000 }) })
  const requestId = response.headers.get('x-request-id') || ''
  const raw = await response.text().catch(() => '')
  const payload = (() => { try { return raw ? JSON.parse(raw) : null } catch { return null } })()
  if (!response.ok) throw Object.assign(new Error(payload?.error?.message || `OpenAI respondeu HTTP ${response.status}.`), { status: response.status, code: 'OPENAI_KNOWLEDGE_ERROR', requestId })
  const usage = normalizeUsage(payload?.usage)
  recordAiUsage({ task: 'knowledge', provider: 'openai', model: selectAiModel('copilot'), usage, result: 'success', metadata: { requestId } })
  return { enabled: true, text: payload?.output_text || '', results: payload?.output || [], source: 'openai', requestId, model: selectAiModel('copilot'), usage }
}

export { TASK_MODELS, VECTOR_STORE_ID }
