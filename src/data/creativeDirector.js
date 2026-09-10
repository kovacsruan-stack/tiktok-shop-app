import {
  buildVisualConcepts,
  getVideoStrategy,
} from './promptLibrary'

export const creativeDirectorRules = {
  pov: [
    'Problema',
    'Produto entra em cena',
    'Uso em primeira pessoa',
    'Resultado + CTA',
  ],

  movimento: [
    'Hook visual',
    'Revelação',
    'Movimento + benefício',
    'CTA',
  ],

  'uso-real': [
    'Problema cotidiano',
    'Produto em uso',
    'Resultado',
    'CTA',
  ],

  unboxing: [
    'Embalagem',
    'Revelação',
    'Primeiro teste',
    'CTA',
  ],

  zoom: [
    'Detalhe',
    'Função',
    'Benefício',
    'CTA',
  ],

  'cobrir-camera': [
    'Apresentação',
    'Aproximação',
    'Mão cobre a câmera',
  ],
}

function chooseSceneCount(product, formatId) {
  const complexity =
    (product?.demo ?? 70) < 65
      ? 1
      : (product?.aiVideo ?? 70) >= 85
        ? 2
        : 3

  if (
    formatId === 'cobrir-camera' ||
    formatId === 'movimento'
  ) {
    return Math.min(complexity, 2)
  }

  return complexity
}

export function buildCreativePlan(
  product,
  formatId = 'uso-real',
  model,
) {
  const scenes =
    creativeDirectorRules[formatId] ||
    creativeDirectorRules['uso-real']

  const saturation =
    product?.saturation ?? 50

  const opportunity =
    product?.opportunity ?? 50

  const sceneCount = chooseSceneCount(
    product,
    formatId,
  )

  const audio =
    product?.preferredAudio === 'speech'
      ? 'speech'
      : 'silent'

  const budget =
    opportunity >= 85
      ? 'balanced'
      : 'economy'

  const videoStrategy =
    getVideoStrategy(
      audio,
      sceneCount,
      budget,
    )

  const visualConcepts =
    buildVisualConcepts({
      product,
      model,
      formatId,
      scenes,
    })

  return {
    formatId,
    duration:
      sceneCount === 1
        ? '4–6s'
        : sceneCount === 2
          ? '8–12s'
          : '12–18s',

    hook:
      formatId === 'pov'
        ? 'Começar em primeira pessoa com o problema já acontecendo'
        : 'Mostrar o problema antes de apresentar a solução',

    scenes,
    sceneCount,
    audio,
    speech: audio === 'speech',
    narration: audio === 'speech',
    videoStrategy,
    budget,

    framing:
      '9:16, produto visível cedo',

    environment:
      'Ambiente cotidiano coerente com a categoria',

    action:
      'Demonstrar uma ação simples que evidencie o benefício',

    cta:
      'Ver produto / Saiba mais',

    rationale:
      saturation >= 60
        ? 'Priorizar diferenciação visual por causa da maior saturação.'
        : 'Priorizar clareza e velocidade na demonstração.',

    confidence: Math.round(
      (opportunity + (100 - saturation)) / 2,
    ),

    visualConcepts,
  }
}
