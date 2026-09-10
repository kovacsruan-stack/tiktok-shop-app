const formatDirections = {
  pov: {
    label: 'POV',
    framing: 'câmera em primeira pessoa, mãos ou perspectiva do usuário quando fizer sentido',
    action: 'mostrar o problema e a solução acontecendo de forma contínua',
  },
  movimento: {
    label: 'Movimento',
    framing: 'plano vertical dinâmico, câmera acompanhando o produto com movimento controlado',
    action: 'usar movimento simples para revelar função, transformação ou benefício',
  },
  'uso-real': {
    label: 'Uso real',
    framing: 'plano vertical natural, enquadramento médio com produto claramente visível',
    action: 'mostrar uma pessoa usando o produto em uma situação cotidiana plausível',
  },
  unboxing: {
    label: 'Unboxing',
    framing: 'plano vertical próximo, embalagem e produto ocupando área central do quadro',
    action: 'abrir, revelar e fazer o primeiro teste do produto',
  },
  zoom: {
    label: 'Zoom',
    framing: 'plano vertical com aproximação progressiva e foco no detalhe funcional',
    action: 'destacar um detalhe que explique visualmente o benefício do produto',
  },
}

const variations = [
  { id: 'a', label: 'Clareza', lighting: 'luz natural suave', style: 'UGC premium natural' },
  { id: 'b', label: 'Demonstração', lighting: 'luz limpa e uniforme', style: 'demo comercial realista' },
  { id: 'c', label: 'Impacto', lighting: 'luz contrastada, sem perder aparência natural', style: 'social-first com hook visual forte' },
  { id: 'd', label: 'Cotidiano', lighting: 'iluminação ambiente realista', style: 'lifestyle espontâneo' },
]

function clean(value, fallback) {
  return String(value ?? fallback).trim()
}

export function buildVisualPrompt({ product, model, formatId = 'uso-real', scene = 'Produto em uso', variation = 0 }) {
  const format = formatDirections[formatId] || formatDirections['uso-real']
  const variant = variations[variation % variations.length]
  const productName = clean(product?.name, 'produto')
  const modelName = clean(model?.name, 'modelo base')
  const category = clean(product?.category, 'categoria cotidiana')

  return [
    `Criar uma imagem vertical 9:16 para conteúdo de descoberta de produto.`,
    `Produto: ${productName}. Categoria: ${category}.`,
    `Modelo: ${modelName}. Preservar identidade visual, traços e aparência aprovados do modelo base.`,
    `Cena: ${scene}.`,
    `Formato: ${format.label}. ${format.framing}.`,
    `Ação: ${format.action}.`,
    `Ambiente coerente com o uso cotidiano do produto, sem elementos que roubem a atenção.`,
    `Iluminação: ${variant.lighting}. Estilo: ${variant.style}.`,
    `O produto deve permanecer consistente, reconhecível e funcionalmente correto.`,
    `Composição pensada para vídeo posterior: sujeito e produto bem separados do fundo, área segura para legendas e leitura imediata da ação.`,
    `Não inserir texto, logotipos inventados, marcas falsas ou elementos que não pertençam à cena.`,
  ].join(' ')
}

export function buildVisualConcepts({ product, model, formatId = 'uso-real', scenes = [] }) {
  const selectedScenes = scenes.length ? scenes : ['Hook visual', 'Produto em uso', 'Detalhe funcional', 'Resultado']

  return selectedScenes.slice(0, 4).map((scene, index) => ({
    id: `${product?.id || 'produto'}-${formatId}-${index + 1}`,
    scene,
    formatId,
    variation: variations[index].label,
    framing: (formatDirections[formatId] || formatDirections['uso-real']).framing,
    prompt: buildVisualPrompt({ product, model, formatId, scene, variation: index }),
    status: 'aguardando-aprovacao',
  }))
}

export { formatDirections, variations }
