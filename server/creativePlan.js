const DEFAULT_TEXT_MODEL = 'gpt-5.6-luna'
const MAX_PROMPT_LENGTH = 9000

function extractText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) return data.output_text
  const chunks = []
  for (const item of data?.output || []) {
    for (const content of item?.content || []) {
      if (typeof content?.text === 'string') chunks.push(content.text)
    }
  }
  return chunks.join('\n').trim()
}

function parseJson(text) {
  const value = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  if (!value) throw new Error('A OpenAI não retornou um plano JSON válido.')
  try { return JSON.parse(value) } catch {}
  let depth = 0
  let inString = false
  let escaped = false
  let start = -1
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index]
    if (escaped) { escaped = false; continue }
    if (char === '\\' && inString) { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue
    if (char === '{') { if (depth === 0) start = index; depth += 1 }
    if (char === '}') {
      depth -= 1
      if (depth === 0 && start >= 0) {
        try { return JSON.parse(value.slice(start, index + 1)) } catch {}
        start = -1
      }
    }
  }
  throw new Error('A OpenAI retornou um plano em formato inválido.')
}

const creativePlanSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    objective: { type: 'string' }, formatId: { type: 'string' }, sceneCount: { type: 'number' },
    audio: { type: 'string' }, budget: { type: 'string' }, hook: { type: 'string' }, cta: { type: 'string' },
    rationale: { type: 'string' }, confidence: { type: 'number' }, environment: { type: 'string' }, action: { type: 'string' },
    visualApproach: { type: 'object', additionalProperties: false, properties: { style: { type: 'string' }, lighting: { type: 'string' }, camera: { type: 'string' }, imageIdeal: { type: 'string' } }, required: ['style','lighting','camera','imageIdeal'] },
    analysis: { type: 'object', additionalProperties: false, properties: { problem: { type: 'string' }, benefits: { type: 'array', items: { type: 'string' } }, audience: { type: 'string' }, naturalEnvironment: { type: 'string' }, idealApproach: { type: 'string' }, demonstrations: { type: 'array', items: { type: 'string' } } }, required: ['problem','benefits','audience','naturalEnvironment','idealApproach','demonstrations'] },
  },
  required: ['objective','formatId','sceneCount','audio','budget','hook','cta','rationale','confidence','environment','action','visualApproach','analysis'],
}

function cleanPlan(plan, fallback) {
  const validFormats = new Set(['pov', 'movimento', 'uso-real', 'unboxing', 'zoom'])
  const validObjectives = new Set(['Vender', 'Explicar', 'Viralizar', 'Testar'])
  const validAudio = new Set(['silent', 'speech'])
  const validBudget = new Set(['economy', 'balanced', 'quality'])
  const formatId = validFormats.has(plan?.formatId) ? plan.formatId : fallback.formatId
  const objective = validObjectives.has(plan?.objective) ? plan.objective : fallback.objective
  const audio = validAudio.has(plan?.audio) ? plan.audio : fallback.audio
  const budget = validBudget.has(plan?.budget) ? plan.budget : fallback.budget
  const sceneCount = Math.max(1, Math.min(3, Number(plan?.sceneCount) || fallback.sceneCount || 1))
  return {
    source: 'openai',
    model: fallback.model,
    objective,
    formatId,
    sceneCount,
    audio,
    budget,
    hook: String(plan?.hook || fallback.hook || '').slice(0, 500),
    cta: String(plan?.cta || fallback.cta || '').slice(0, 300),
    rationale: String(plan?.rationale || fallback.rationale || '').slice(0, 900),
    confidence: Math.max(0, Math.min(100, Number(plan?.confidence) || fallback.confidence || 50)),
    environment: String(plan?.environment || fallback.environment || '').slice(0, 500),
    action: String(plan?.action || fallback.action || '').slice(0, 500),
    visualApproach: {
      ...(fallback.visualApproach || {}),
      ...(plan?.visualApproach || {}),
    },
    analysis: plan?.analysis && typeof plan.analysis === 'object' ? plan.analysis : fallback.analysis,
  }
}

export async function generateCreativePlan({ product, model, objective, audioMode = 'auto', localPlan, apiKey, textModel }) {
  if (!apiKey) {
    const error = new Error('OpenAI não está configurada para o Diretor Criativo.')
    error.status = 500
    error.code = 'OPENAI_TEXT_NOT_CONFIGURED'
    throw error
  }

  const productJson = JSON.stringify({
    name: product?.name,
    category: product?.category,
    description: product?.description,
    problem: product?.problem || product?.aiAnalysis?.problem,
    benefits: product?.benefits || product?.aiAnalysis?.benefits,
    audience: product?.audience || product?.aiAnalysis?.audience,
    materials: product?.materials,
    colors: product?.colors,
    details: product?.details,
    useMoments: product?.useMoments,
    demonstrations: product?.demonstrations || product?.aiAnalysis?.demonstrations,
    scores: product?.scores,
  })
  const modelJson = JSON.stringify({
    name: model?.name,
    characteristics: model?.characteristics,
    rules: model?.rules,
  })
  const fallbackJson = JSON.stringify({
    objective,
    formatId: localPlan?.formatId,
    sceneCount: localPlan?.sceneCount,
    audio: localPlan?.audio,
    budget: localPlan?.budget,
    hook: localPlan?.hook,
    cta: localPlan?.cta,
    rationale: localPlan?.rationale,
    confidence: localPlan?.confidence,
    environment: localPlan?.environment,
    action: localPlan?.action,
    visualApproach: localPlan?.visualApproach,
    analysis: localPlan?.analysis,
  })

  const prompt = `Você é o Diretor Criativo do produto Achados em 1 Min. Analise o produto e escolha a melhor estratégia para conteúdo social vertical. Não invente características do produto. Priorize demonstração real, clareza comercial e viabilidade visual. O objetivo informado pelo usuário é ${objective}.\n\nProduto:\n${productJson}\n\nModelo visual:\n${modelJson}\n\nPlano local inicial:\n${fallbackJson}\n\nRetorne SOMENTE JSON válido, sem markdown, com este formato:\n{"objective":"Vender|Explicar|Viralizar|Testar","formatId":"pov|movimento|uso-real|unboxing|zoom","sceneCount":1,"audio":"silent|speech","budget":"economy|balanced|quality","hook":"","cta":"","rationale":"","confidence":0,"environment":"","action":"","visualApproach":{"style":"","lighting":"","camera":"","imageIdeal":""},"analysis":{"problem":"","benefits":[],"audience":"","naturalEnvironment":"","idealApproach":"","demonstrations":[]}}`

  if (prompt.length > MAX_PROMPT_LENGTH) {
    const error = new Error('Contexto do Diretor Criativo excedeu o limite permitido.')
    error.status = 400
    error.code = 'CREATIVE_CONTEXT_TOO_LARGE'
    throw error
  }

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: textModel || process.env.OPENAI_TEXT_MODEL || DEFAULT_TEXT_MODEL,
      input: prompt,
      text: { format: { type: 'json_schema', name: 'creative_plan', strict: true, schema: creativePlanSchema } },
      max_output_tokens: 1400,
    }),
  })

  const text = await response.text()
  let data = null
  try { data = JSON.parse(text) } catch {}
  if (!response.ok) {
    const error = new Error(data?.error?.message || `OpenAI respondeu HTTP ${response.status}.`)
    error.status = response.status
    error.code = 'OPENAI_CREATIVE_PLAN_FAILED'
    throw error
  }

  const parsed = parseJson(extractText(data))
  return cleanPlan(parsed, { ...localPlan, objective, model: textModel || process.env.OPENAI_TEXT_MODEL || DEFAULT_TEXT_MODEL })
}
