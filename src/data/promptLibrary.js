const formatDirections = {
  pov: {
    label: 'POV',
    framing: 'câmera em primeira pessoa, mãos ou perspectiva do usuário quando fizer sentido',
    action: 'mostrar o problema e a solução acontecendo de forma contínua',
  },

  movimento: {
    label: 'Movimento',
    framing: 'plano vertical natural, câmera estável quando a fonte for fixa e movimento mínimo quando a ação exigir',
    action: 'usar um movimento simples para revelar função, transformação ou benefício',
  },

  'uso-real': {
    label: 'Uso real',
    framing: 'plano vertical natural, enquadramento próximo ou médio com produto claramente visível',
    action: 'mostrar uma pessoa usando o produto em uma situação cotidiana plausível',
  },

  unboxing: {
    label: 'Unboxing',
    framing: 'plano vertical próximo, embalagem e produto ocupando área relevante do quadro',
    action: 'abrir, revelar e fazer o primeiro teste do produto',
  },

  zoom: {
    label: 'Aproximação',
    framing: 'plano vertical com aproximação física ou mudança corporal sutil, sem zoom digital',
    action: 'destacar um detalhe funcional que explique visualmente o benefício',
  },

  'cobrir-camera': {
    label: 'Cobrir câmera',
    framing: 'enquadramento vertical preservado até a mão cobrir a lente',
    action: 'apresentar o produto e aproximar-se naturalmente até cobrir a câmera',
  },
}

const variations = [
  {
    id: 'a',
    label: 'Clareza',
    lighting: 'luz natural suave',
    style: 'UGC natural e limpo',
  },
  {
    id: 'b',
    label: 'Demonstração',
    lighting: 'luz limpa e uniforme',
    style: 'demonstração realista',
  },
  {
    id: 'c',
    label: 'Impacto',
    lighting: 'luz contrastada sem perder aparência natural',
    style: 'social-first com hook visual forte',
  },
  {
    id: 'd',
    label: 'Cotidiano',
    lighting: 'iluminação ambiente realista',
    style: 'lifestyle espontâneo',
  },
]

const globalImageRules = [
  'formato vertical 9:16',
  'aparência de smartphone comum e conteúdo UGC espontâneo',
  'produto fiel à referência: forma, proporções, materiais, cores, textura, rótulos e detalhes visíveis',
  'ambiente cotidiano coerente com o uso, sem estúdio e sem estética de catálogo',
  'mãos e anatomia naturais quando visíveis, com contato físico plausível com o produto',
  'sem texto inventado, marcas falsas, objetos duplicados ou elementos que não pertençam à cena',
  'variar deliberadamente roupa, acessórios, ambiente, fundo, iluminação, pose, expressão e enquadramento entre gerações, salvo solicitação explícita de manutenção',
]

const globalSilentVideoRules = [
  'imagem fornecida é a primeira frame e fonte de verdade visual',
  'uma única tomada contínua, sem cortes, transições ou troca de cenário',
  'preservar identidade, produto, roupa, ambiente, iluminação, perspectiva e composição',
  'movimento pequeno, natural, contínuo e fisicamente plausível',
  'sem fala, sem movimento de boca e sem palavras faladas',
  'áudio somente dos sons naturais da ação, sem música ou trilha',
  'sem morphing, deformação do produto, dedos extras, objetos duplicados, física impossível ou efeitos cinematográficos',
]

const globalSpeechVideoRules = [
  'imagem fornecida é a primeira frame e fonte de verdade visual',
  'uma única tomada contínua por cena, sem cortes internos',
  'preservar identidade, produto, roupa, ambiente, iluminação, perspectiva e composição',
  'movimento pequeno, natural, contínuo e fisicamente plausível',
  'fala em português do Brasil com voz natural e ritmo conversacional',
  'sincronizar fala e movimento sem exagerar a expressão facial',
  'sem música, trilha ou efeitos sonoros adicionados',
  'sem morphing, deformação do produto, dedos extras, objetos duplicados, física impossível ou efeitos cinematográficos',
]

const movementTemplates = {
  approach:
    'A pessoa faz um pequeno passo ou deslocamento de peso em direção à câmera fixa para aproximar o produto. Se sair do enquadramento, usar meio passo. A câmera não faz zoom nem se reposiciona.',

  coverCamera:
    'A pessoa apresenta o produto com um gesto curto, aproxima-se naturalmente da câmera fixa e usa a mão livre para cobrir a lente. O vídeo termina no momento em que a lente fica coberta.',

  coverCameraNoProduct:
    'Com as mãos vazias, a pessoa se aproxima naturalmente da câmera fixa e cobre a lente com a mão. O vídeo termina imediatamente quando a lente fica coberta.',

  showProduct:
    'A pessoa segura o produto com uma pegada natural e faz um pequeno gesto de apresentação, rotação ou ajuste que revele detalhes reais sem inventar funcionalidades.',

  realUse:
    'A pessoa executa a menor ação realista que demonstra a função do produto, respeitando tamanho, peso, suporte, gravidade e contato físico.',
}

const videoStrategies = {
  silent: {
    label: 'Sem fala',
    audio: 'sons naturais da ação, sem música',
    rules: globalSilentVideoRules,
  },

  speech: {
    label: 'Com fala',
    audio: 'voz natural em português do Brasil e sons discretos da ação, sem música',
    rules: globalSpeechVideoRules,
  },
}

const sceneStrategies = {
  1: {
    label: '1 cena',
    duration: '4–6s',
    structure: [
      'Hook + demonstração ou apresentação + fechamento',
    ],
    budget: 'economy-first',
  },

  2: {
    label: '2 cenas',
    duration: '8–12s',
    structure: [
      'Hook + apresentação',
      'Demonstração + CTA',
    ],
    budget: 'balanced',
  },

  3: {
    label: '3 cenas',
    duration: '12–18s',
    structure: [
      'Hook',
      'Problema ou demonstração',
      'Resultado + CTA',
    ],
    budget: 'full',
  },
}

const budgetProfiles = {
  economy: {
    label: 'Economy',
    mode: 'economy',
    draft: true,
    resolution: 'draft',
    maxScenes: 1,
    preferDuration: 'short',
    description:
      'Validar rapidamente a ideia e o movimento antes do render final.',
  },

  balanced: {
    label: 'Balanced',
    mode: 'balanced',
    draft: true,
    resolution: 'draft',
    maxScenes: 2,
    preferDuration: 'short',
    description:
      'Equilibrar qualidade de validação e gasto de créditos.',
  },

  quality: {
    label: 'Quality',
    mode: 'quality',
    draft: false,
    resolution: 'final',
    maxScenes: 3,
    preferDuration: 'short',
    description:
      'Gerar a versão final somente após aprovação do conceito e do rascunho.',
  },
}

function clean(value, fallback) {
  return String(value ?? fallback).trim()
}

function sanitizeModelRules(rules = []) {
  const blockedPatterns = [
    /\broupa(s)?\b/i,
    /\bvestido(s)?\b/i,
    /\bcamisa(s)?\b/i,
    /\bblusa(s)?\b/i,
    /\bshort(s)?\b/i,
    /\bcalça(s)?\b/i,
    /\bconjunto(s)?\b/i,
    /\bacessório(s)?\b/i,
    /\bambiente(s)?\b/i,
    /\bcenário(s)?\b/i,
    /\bfundo(s)?\b/i,
    /\biluminação\b/i,
    /\biluminaç(?:ão|ões)\b/i,
    /\bluz(es)?\b/i,
    /\benquadramento(s)?\b/i,
    /\bcâmera(s)?\b/i,
    /\bpose(s)?\b/i,
    /\bexpressão(ões)?\b/i,
  ]

  return (Array.isArray(rules) ? rules : [])
    .map(rule => clean(rule, ''))
    .filter(Boolean)
    .filter(rule => !blockedPatterns.some(pattern => pattern.test(rule)))
}

export function getVideoStrategy(
  audio = 'silent',
  scenes = 1,
  budget = 'economy',
) {
  const normalizedScenes = Math.max(
    1,
    Math.min(3, Number(scenes) || 1),
  )

  const audioStrategy =
    videoStrategies[audio] || videoStrategies.silent

  const sceneStrategy = sceneStrategies[normalizedScenes]

  const budgetProfile =
    budgetProfiles[budget] || budgetProfiles.economy

  return {
    audio,
    audioLabel: audioStrategy.label,
    audioDescription: audioStrategy.audio,
    scenes: normalizedScenes,
    sceneLabel: sceneStrategy.label,
    duration: sceneStrategy.duration,
    structure: sceneStrategy.structure,
    budget,
    budgetLabel: budgetProfile.label,
    budgetProfile,
    rules: audioStrategy.rules,
  }
}

export function buildVisualPrompt({
  product,
  model,
  formatId = 'uso-real',
  scene = 'Produto em uso',
  variation = 0,
}) {
  const format =
    formatDirections[formatId] ||
    formatDirections['uso-real']

  const variant =
    variations[variation % variations.length]

  const productName = clean(
    product?.name,
    'produto',
  )

  const modelName = clean(
    model?.name,
    'modelo base',
  )
  const referenceCount = model?.references?.length || 0
  const modelRules = sanitizeModelRules(model?.rules)
  const consistencyRules = modelRules.length
    ? modelRules.join('; ')
    : 'preservar identidade visual aprovada sem fixar roupa, ambiente, iluminação, pose ou enquadramento'

  const category = clean(
    product?.category,
    'categoria cotidiana',
  )

  return [
    'Criar uma imagem vertical 9:16 para conteúdo UGC de descoberta de produto.',
    `Produto: ${productName}. Categoria: ${category}.`,
    `Modelo: ${modelName}. ${referenceCount ? `Usar ${referenceCount} referência(s) visual(is) selecionada(s) quando o provider suportar imagens de referência.` : ''} Regras de identidade: ${consistencyRules}.`,
    'IMPORTANTE: preservar somente a identidade visual da modelo. Não copiar roupa, acessórios, cenário, ambiente, fundo, iluminação, pose, expressão, câmera ou enquadramento das referências.',
    'VARIAÇÃO OBRIGATÓRIA: variar roupa, acessórios, ambiente, fundo, iluminação, pose, expressão e enquadramento conforme a campanha. Nunca tratar esses elementos como parte fixa da identidade.',
    `Cena: ${scene}.`,
    `Formato: ${format.label}. ${format.framing}.`,
    `Ação: ${format.action}.`,
    `Regras visuais: ${globalImageRules.join('; ')}.`,
    'Ambiente coerente com o uso cotidiano do produto, escolhido especificamente para esta cena.',
    `Iluminação: ${variant.lighting}. Estilo: ${variant.style}.`,
    'Composição pensada para vídeo posterior: sujeito e produto bem separados do fundo e leitura imediata da ação.',
  ].join(' ')
}

export function buildVideoPrompt({
  product,
  model,
  formatId = 'uso-real',
  audio = 'silent',
  scenes = 1,
  budget = 'economy',
  action,
  dialogue = '',
  sceneDescription = '',
  environment = '',
  framing = '',
  lighting = '',
  style = '',
  duration = '',
  aspectRatio = '9:16',
  audioMode = 'native',
  cameraMotion = '',
  consistencyNotes = [],
}) {
  const productName = clean(
    product?.name,
    'produto',
  )

  const modelName = clean(
    model?.name,
    'modelo base',
  )
  const referenceCount = model?.references?.length || 0
  const modelRules = sanitizeModelRules(model?.rules)
  const consistencyRules = modelRules.length
    ? modelRules.join('; ')
    : 'preservar identidade visual aprovada'

  const format =
    formatDirections[formatId] ||
    formatDirections['uso-real']

  const strategy = getVideoStrategy(
    audio,
    scenes,
    budget,
  )

  const movement =
    action || movementTemplates.realUse

  const speechLine =
    audio === 'speech' && dialogue
      ? `A pessoa diz exatamente, em português do Brasil: ${dialogue}`
      : ''

  return [
    `Criar vídeo vertical ${aspectRatio} de UGC para ${productName}.`,
    `Modelo: ${modelName}. ${referenceCount ? `Usar ${referenceCount} referência(s) visual(is) selecionada(s) quando o provider suportar imagens de referência.` : ''} Formato: ${format.label}. Regras de identidade: ${consistencyRules}.`,
    'A imagem fornecida é a primeira frame e a fonte de verdade visual.',
    `Cena: ${sceneDescription || format.action}.`,
    `Ação: ${movement}.`,
    environment ? `Ambiente: ${environment}.` : '',
    framing ? `Enquadramento: ${framing}.` : '',
    lighting ? `Iluminação: ${lighting}.` : '',
    style ? `Estilo visual: ${style}.` : '',
    duration ? `Duração desejada: ${duration}.` : '',
    cameraMotion ? `Movimento de câmera: ${cameraMotion}.` : '',
    'Preservar produto e identidade da modelo na primeira frame; não usar a roupa, ambiente, iluminação, perspectiva ou composição da referência como regra para futuras cenas.',
    strategy.rules.join('. '),
    speechLine,
    `Áudio: ${strategy.audioDescription}.`,
    audioMode === 'native'
      ? 'Usar áudio nativo do modelo quando houver fala ou sons naturais da ação.'
      : audioMode === 'none'
        ? 'Não adicionar áudio.'
        : 'Preparar o vídeo para áudio separado em etapa futura.',
    consistencyNotes.length
      ? `Restrições de consistência: ${consistencyNotes.join('; ')}.`
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}

export function buildVisualConcepts({
  product,
  model,
  formatId = 'uso-real',
  scenes = [],
}) {
  const selectedScenes = scenes.length
    ? scenes
    : [
        'Hook visual',
        'Produto em uso',
        'Detalhe funcional',
        'Resultado',
      ]

  return selectedScenes
    .slice(0, 4)
    .map((scene, index) => ({
      id: `${product?.id || 'produto'}-${formatId}-${index + 1}`,
      index,
      scene,
      formatId,
      variation:
        variations[index % variations.length].label,
      lighting:
        variations[index % variations.length].lighting,
      style:
        variations[index % variations.length].style,
      framing: (
        formatDirections[formatId] ||
        formatDirections['uso-real']
      ).framing,
      prompt: buildVisualPrompt({
        product,
        model,
        formatId,
        scene,
        variation: index,
      }),
      status: 'aguardando-aprovacao',
    }))
}

export {
  formatDirections,
  variations,
  movementTemplates,
  videoStrategies,
  sceneStrategies,
  budgetProfiles,
  globalImageRules,
  globalSilentVideoRules,
  globalSpeechVideoRules,
}
