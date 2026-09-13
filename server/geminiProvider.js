import { recordAiUsage } from './aiCostCenter.js'

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash'
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

function compact(value, max = 18000) {
  try {
    const text = typeof value === 'string' ? value : JSON.stringify(value)
    return text.length > max ? `${text.slice(0, max)}…` : text
  } catch {
    return ''
  }
}

function normalizeUsage(usage = {}) {
  const inputTokens = Number(usage?.promptTokenCount || usage?.prompt_token_count || 0)
  const outputTokens = Number(usage?.candidatesTokenCount || usage?.candidates_token_count || 0)
  const totalTokens = Number(usage?.totalTokenCount || usage?.total_token_count || inputTokens + outputTokens)
  return { inputTokens, outputTokens, totalTokens }
}

function parseJson(text) {
  if (!text) throw Object.assign(new Error('Gemini retornou uma resposta vazia.'), { code: 'GEMINI_EMPTY_OUTPUT', status: 502 })
  try { return JSON.parse(text) } catch {
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) throw Object.assign(new Error('Gemini retornou JSON inválido.'), { code: 'GEMINI_INVALID_OUTPUT', status: 502 })
    try { return JSON.parse(match[0]) } catch {
      throw Object.assign(new Error('Gemini retornou JSON inválido.'), { code: 'GEMINI_INVALID_OUTPUT', status: 502 })
    }
  }
}

function schemaForGemini(schema) {
  if (!schema) return undefined
  const clone = JSON.parse(JSON.stringify(schema))
  delete clone.$schema
  delete clone.additionalProperties
  return clone
}

function extractText(payload) {
  return payload?.candidates?.flatMap(candidate => candidate?.content?.parts || [])
    .map(part => part?.text || '')
    .filter(Boolean)
    .join('') || ''
}

export function selectGeminiModel(task = 'default') {
  const envKey = `GEMINI_${String(task).replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase()}_MODEL`
  return process.env[envKey] || DEFAULT_GEMINI_MODEL
}

export async function geminiGenerate({ apiKey, model = DEFAULT_GEMINI_MODEL, instructions = '', input, schema, googleSearch = false, maxOutputTokens = 2400, task = 'default' }) {
  if (!apiKey) throw Object.assign(new Error('GEMINI_API_KEY não configurada.'), { code: 'GEMINI_KEY_MISSING', status: 503 })

  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
  const body = {
    systemInstruction: instructions ? { parts: [{ text: instructions }] } : undefined,
    contents: [{ role: 'user', parts: [{ text: typeof input === 'string' ? input : compact(input) }] }],
    generationConfig: {
      maxOutputTokens,
      ...(schema ? { responseMimeType: 'application/json', responseSchema: schemaForGemini(schema) } : {}),
    },
    ...(googleSearch ? { tools: [{ googleSearch: {} }] } : {}),
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const requestId = response.headers.get('x-request-id') || ''
  const raw = await response.text().catch(() => '')
  let payload = null
  try { payload = raw ? JSON.parse(raw) : null } catch { /* handled below */ }
  if (!response.ok) {
    const message = payload?.error?.message || `Gemini respondeu HTTP ${response.status}.`
    throw Object.assign(new Error(message), { status: response.status, code: 'GEMINI_API_ERROR', requestId })
  }
  const text = extractText(payload)
  const data = schema ? parseJson(text) : text
  const usage = normalizeUsage(payload?.usageMetadata)
  recordAiUsage({ task, provider: 'gemini', model, usage, result: 'success', metadata: { googleSearch } })
  return { data, model, requestId, usage, groundingMetadata: payload?.candidates?.[0]?.groundingMetadata || null }
}

export async function analyzeProductWithGemini({ apiKey, product, query = '' }) {
  return geminiGenerate({
    apiKey,
    model: selectGeminiModel('productResearch'),
    task: 'productResearch',
    googleSearch: true,
    instructions: 'Você é o analista de produto do Achados em 1 Min. Pesquise na Web quando necessário. Separe fatos encontrados de inferências. Não invente preço, vendas, avaliações ou disponibilidade. Avalie potencial comercial e para conteúdo vertical.',
    input: `Produto: ${compact(product)}\nBusca original: ${query}`,
    schema: {
      type: 'object',
      properties: {
        verdict: { type: 'string', enum: ['strong', 'test', 'weak'] },
        score: { type: 'number' },
        trend: { type: 'number' },
        commercialPotential: { type: 'number' },
        audience: { type: 'string' },
        problem: { type: 'string' },
        benefits: { type: 'array', items: { type: 'string' } },
        winningAngle: { type: 'string' },
        hook: { type: 'string' },
        rationale: { type: 'string' },
        confidence: { type: 'number' },
      },
      required: ['verdict','score','trend','commercialPotential','audience','problem','benefits','winningAngle','hook','rationale','confidence'],
    },
  })
}

export async function generateContentWithGemini({ apiKey, product, plan, performance = null }) {
  return geminiGenerate({
    apiKey,
    model: selectGeminiModel('creative'),
    task: 'creative',
    instructions: 'Crie copy curta, natural e comercial em português do Brasil para conteúdo vertical. Não invente fatos sobre o produto e evite promessas absolutas.',
    input: `Produto: ${compact(product)}\nPlano: ${compact(plan)}\nAprendizados: ${compact(performance)}`,
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        caption: { type: 'string' },
        hook: { type: 'string' },
        cta: { type: 'string' },
        hashtags: { type: 'array', items: { type: 'string' } },
        keywords: { type: 'array', items: { type: 'string' } },
      },
      required: ['title','caption','hook','cta','hashtags','keywords'],
    },
  })
}
