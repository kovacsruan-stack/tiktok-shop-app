const timeoutMs = 30000

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
}

function cleanJsonText(text = '') {
  const value = String(text || '').trim()
  if (!value) return ''
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
  return (fenced?.[1] || value).trim()
}

function parseOutputText(data) {
  if (typeof data?.output_text === 'string') return data.output_text
  const messages = Array.isArray(data?.output) ? data.output : []
  return messages
    .filter(item => item?.type === 'message')
    .flatMap(item => Array.isArray(item.content) ? item.content : [])
    .map(item => item?.text || '')
    .filter(Boolean)
    .join('\n')
}

async function callOpenAI({ input, tools = [] } = {}) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_PRODUCT_AI_MODEL || 'gpt-5.6-luna',
        input,
        tools,
        text: {
          format: {
            type: 'json_schema',
            name: 'product_analysis',
            strict: true,
            schema: {
              type: 'object',
              additionalProperties: false,
              properties: {
                name: { type: 'string' },
                category: { type: 'string' },
                description: { type: 'string' },
                price: { type: ['number', 'null'] },
                currency: { type: 'string' },
                imageUrl: { type: 'string' },
                productUrl: { type: 'string' },
                audience: { type: 'string' },
                problem: { type: 'string' },
                benefits: { type: 'array', items: { type: 'string' } },
                demonstrations: { type: 'array', items: { type: 'string' } },
                useMoments: { type: 'array', items: { type: 'string' } },
                materials: { type: 'array', items: { type: 'string' } },
                demand: { type: 'number' },
                trend: { type: 'number' },
                competition: { type: 'number' },
                viral: { type: 'number' },
                demonstrability: { type: 'number' },
                videoPotential: { type: 'number' },
                commercialPotential: { type: 'number' },
                differentiation: { type: 'number' },
                productionFeasibility: { type: 'number' },
                confidence: { type: 'number' },
                score: { type: 'number' },
                recommendation: { type: 'string' },
                rationale: { type: 'string' },
              },
              required: ['name','category','description','price','currency','imageUrl','productUrl','audience','problem','benefits','demonstrations','useMoments','materials','demand','trend','competition','viral','demonstrability','videoPotential','commercialPotential','differentiation','productionFeasibility','confidence','score','recommendation','rationale'],
            },
          },
        },
      }),
      signal: controller.signal,
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) return null
    const text = parseOutputText(data)
    try { return JSON.parse(cleanJsonText(text)) } catch { return null }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function buildInput(product, query = '') {
  const image = String(product?.image || '')
  const safeProduct = { ...product }
  if (safeProduct.image?.startsWith('data:')) safeProduct.image = '[imagem enviada como entrada visual]'
  const content = [{
    type: 'input_text',
    text: `Consulta: ${query || 'produto'}\nProduto disponível:\n${JSON.stringify(safeProduct).slice(0, 12000)}\n\nPesquise a web quando isso ajudar a confirmar nome, categoria, página, preço e sinais de mercado. Se houver imagem, use-a para identificar visualmente o produto. Para score, use evidências encontradas e explicite no rationale quando algum sinal estiver apenas estimado.`,
  }]
  if (/^data:image\/(png|jpeg|webp);base64,/i.test(image)) {
    content.push({ type: 'input_image', image_url: image })
  } else if (/^https:\/\//i.test(image)) {
    try {
      const hostname = new URL(image).hostname.toLowerCase()
      if (hostname !== 'localhost' && !hostname.endsWith('.local')) content.push({ type: 'input_image', image_url: image })
    } catch {}
  }
  return [
    { role: 'system', content: `Você é o analista de produtos do Achados em 1 Min. Faça uma análise comercial para criação de conteúdo de curto formato. Nunca invente preço, vendas, avaliações, disponibilidade ou fatos específicos. Se não houver evidência, deixe o campo vazio/0 e reduza a confiança. O score deve refletir evidência real e potencial de conteúdo, não um número padrão. Priorize produtos demonstráveis em vídeo, com benefício claro, problema claro, intenção de compra e possibilidade de diferenciação. Retorne apenas o JSON solicitado.` },
    { role: 'user', content },
  ]
}

export async function analyzeProductWithOpenAI(product = {}, query = '') {
  return callOpenAI({
    input: buildInput(product, query),
    tools: [{ type: 'web_search' }],
  })
}

export function mergeAiProduct(product = {}, ai = {}) {
  if (!ai) return product
  const score = clamp(ai.score)
  const normalized = {
    ...product,
    name: ai.name || product.name,
    category: ai.category || product.category,
    description: ai.description || product.description,
    price: ai.price ?? product.price ?? null,
    currency: ai.currency || product.currency || 'BRL',
    url: ai.productUrl || product.url || '',
    image: ai.imageUrl || product.image || null,
    images: [...new Set([ai.imageUrl, ...(product.images || [])].filter(Boolean))],
    audience: ai.audience || product.audience || '',
    problem: ai.problem || product.problem || '',
    benefits: ai.benefits?.length ? ai.benefits : (product.benefits || []),
    demonstrations: ai.demonstrations?.length ? ai.demonstrations : (product.demonstrations || []),
    useMoments: ai.useMoments?.length ? ai.useMoments : (product.useMoments || []),
    materials: ai.materials?.length ? ai.materials : (product.materials || []),
    viral: clamp(ai.viral),
    aiVideo: clamp(ai.videoPotential),
    commercial: clamp(ai.commercialPotential),
    saturation: clamp(ai.competition),
    opportunity: score,
    scores: {
      ...(product.scores || {}),
      viral: clamp(ai.viral),
      aiVideo: clamp(ai.videoPotential),
      commercial: clamp(ai.commercialPotential),
      saturation: clamp(ai.competition),
      opportunity: score,
    },
    sourceMetadata: {
      ...(product.sourceMetadata || {}),
      aiProvider: 'openai',
      aiModel: process.env.OPENAI_PRODUCT_AI_MODEL || 'gpt-5.6-luna',
      aiAnalyzedAt: new Date().toISOString(),
      aiConfidence: clamp(ai.confidence),
      aiRationale: ai.rationale || '',
    },
  }
  normalized.opportunityScore = {
    ...(product.opportunityScore || {}),
    score,
    recommendation: ai.recommendation || (score >= 80 ? 'Produce Now' : score >= 65 ? 'Test' : score >= 45 ? 'Observe' : 'Ignore'),
    explanation: ai.rationale || `Score baseado em pesquisa e evidências do produto. Confiança ${clamp(ai.confidence)}%.`,
    isAi: true,
    aiConfidence: clamp(ai.confidence),
    dimensions: {
      demand: { label: 'Demanda', value: clamp(ai.demand) },
      trend: { label: 'Tendência', value: clamp(ai.trend) },
      competition: { label: 'Concorrência', value: clamp(100 - ai.competition) },
      viral: { label: 'Potencial viral', value: clamp(ai.viral) },
      demonstrability: { label: 'Demonstração', value: clamp(ai.demonstrability) },
      aiVideoFeasibility: { label: 'Vídeo IA', value: clamp(ai.videoPotential) },
      commercialPotential: { label: 'Comercial', value: clamp(ai.commercialPotential) },
      differentiation: { label: 'Diferenciação', value: clamp(ai.differentiation) },
      productionFeasibility: { label: 'Produção', value: clamp(ai.productionFeasibility) },
      saturation: { label: 'Saturação', value: clamp(100 - ai.competition) },
    },
    research: {
      ...(product.research || {}),
      status: 'Análise por IA + pesquisa web',
      confidence: clamp(ai.confidence),
      demand: clamp(ai.demand),
      trend: clamp(ai.trend),
      competition: clamp(ai.competition),
      saturation: clamp(ai.competition),
      viral: clamp(ai.viral),
      demonstrability: clamp(ai.demonstrability),
      videoPotential: clamp(ai.videoPotential),
      commercialPotential: clamp(ai.commercialPotential),
      differentiation: clamp(ai.differentiation),
      productionFeasibility: clamp(ai.productionFeasibility),
      evidence: {
        ...(product.research?.evidence || {}),
        problem: ai.problem || product.problem || '',
        audience: ai.audience || product.audience || '',
        benefits: ai.benefits || product.benefits || [],
        demonstrations: ai.demonstrations || product.demonstrations || [],
        useMoments: ai.useMoments || product.useMoments || [],
        materials: ai.materials || product.materials || [],
      },
    },
  }
  return normalized
}
