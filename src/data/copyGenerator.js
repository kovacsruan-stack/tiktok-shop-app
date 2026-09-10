export function buildPublishingCopy({
  product,
  objective = 'Vender',
  plan,
  analysis,
  videoVersion,
  variant = 1,
}) {
  const benefit = analysis?.benefits?.[0] || 'benefício principal'
  const problem = analysis?.problem || 'um problema do dia a dia'
  const audience = analysis?.audience || 'quem precisa de praticidade'
  const tone = variant % 2 === 0 ? 'direto' : 'social'
  const hook = tone === 'social'
    ? `${product.name}: a forma mais simples de resolver ${problem.toLowerCase()}`
    : `Se você ainda sofre com ${problem.toLowerCase()}, olha isso`
  const caption = `${product.name} foi pensado para ${audience.toLowerCase()}. Neste criativo, a ideia é mostrar ${benefit.toLowerCase()} com ${plan.formatLabel.toLowerCase()} e leitura imediata do uso real.`
  const cta = objective === 'Explicar'
    ? 'Quer ver mais detalhes? Me chama que eu te mostro.'
    : objective === 'Viralizar'
      ? 'Salva este vídeo para testar depois.'
      : plan.cta
  const hashtags = [
    '#achadosem1min',
    `#${product.category.toLowerCase()}`,
    '#ugc',
    '#produtoviral',
    videoVersion ? `#versao${videoVersion.version}` : '#conteudo',
  ]

  return {
    version: variant,
    hook,
    caption,
    cta,
    hashtags,
    status: 'generated',
  }
}
