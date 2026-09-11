const DEFAULT_MODEL = process.env.OPENAI_VISION_MODEL || 'gpt-4.1-mini'

function cleanText(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback
}

function parseJson(content) {
  const raw = cleanText(content).replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
  try {
    return JSON.parse(raw)
  } catch {
    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}')
    if (start >= 0 && end > start) return JSON.parse(raw.slice(start, end + 1))
    throw new Error('A IA não retornou os dados do modelo em um formato válido.')
  }
}

export async function analyzeModelReferences({ images = [], apiKey }) {
  if (!apiKey) return { ok: false, status: 400, error: { code: 'OPENAI_KEY_MISSING', message: 'Configure a API Key da OpenAI antes de usar a análise por IA.' } }
  const validImages = images.filter(image => typeof image === 'string' && image.startsWith('data:image/')).slice(0, 8)
  if (!validImages.length) return { ok: false, status: 400, error: { code: 'MODEL_IMAGES_REQUIRED', message: 'Adicione pelo menos uma foto de referência.' } }

  const content = [
    {
      type: 'text',
      text: `Analise estas fotos de referência de uma mesma modelo/pessoa para criar um perfil visual reutilizável em campanhas de conteúdo. Não identifique a pessoa e não invente dados pessoais. Gere somente informações visuais observáveis e úteis para consistência de identidade visual. Responda APENAS JSON válido neste formato: {"name":"nome curto","description":"perfil visual em 1-3 frases","characteristics":["característica 1","característica 2"],"rules":["regra 1","regra 2"]}. Inclua entre 4 e 8 características e entre 3 e 6 regras. As características e regras devem preservar somente elementos de identidade visual relativamente estáveis, como traços faciais observáveis, cabelo, tom de pele e outros atributos visuais úteis para reconhecer a mesma modelo. NÃO transforme em regra fixa: roupa, conjunto, acessórios de moda, cenário, ambiente, fundo, iluminação, enquadramento, câmera, pose ou expressão. Esses elementos devem variar livremente nas próximas gerações. Não descreva roupas ou ambientes das fotos como algo que precise ser repetido. Inclua nas regras uma instrução explícita de que roupa, ambiente, iluminação, enquadramento, pose e composição devem variar conforme cada campanha, salvo solicitação contrária do usuário.`,
    },
    ...validImages.map(image => ({ type: 'image_url', image_url: { url: image, detail: 'low' } })),
  ]

  let response
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'Você é um diretor de consistência visual. Analise referências de imagem com objetividade e segurança. Separe identidade visual da direção criativa da cena.' },
          { role: 'user', content },
        ],
      }),
    })
  } catch (error) {
    return { ok: false, status: 502, error: { code: 'OPENAI_UNREACHABLE', message: `Não foi possível alcançar a OpenAI. ${error.message || ''}`.trim() } }
  }

  const raw = await response.text().catch(() => '')
  if (!response.ok) {
    let message = raw.slice(0, 300)
    try { message = JSON.parse(raw)?.error?.message || message } catch {}
    return { ok: false, status: response.status, error: { code: 'OPENAI_ANALYSIS_ERROR', message } }
  }

  try {
    const payload = JSON.parse(raw)
    const result = parseJson(payload.choices?.[0]?.message?.content || '')
    return {
      ok: true,
      status: 200,
      model: DEFAULT_MODEL,
      result: {
        name: cleanText(result.name),
        description: cleanText(result.description),
        characteristics: Array.isArray(result.characteristics) ? result.characteristics.map(item => cleanText(item)).filter(Boolean).slice(0, 8) : [],
        rules: Array.isArray(result.rules) ? result.rules.map(item => cleanText(item)).filter(Boolean).slice(0, 6) : [],
      },
    }
  } catch (error) {
    return { ok: false, status: 502, error: { code: 'OPENAI_ANALYSIS_PARSE_ERROR', message: error.message || 'Não foi possível interpretar a resposta da IA.' } }
  }
}
