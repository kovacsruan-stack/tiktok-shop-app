function formatCurrency(value) {
  if (typeof value !== 'number') {
    return ''
  }

  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  }).format(value)
}

export function analyzeProduct(product, objective = 'Vender') {
  const aiAnalysis = product?.aiAnalysis || {}
  const benefits = product?.benefits || aiAnalysis.benefits || ['Benefício principal visual']
  const demonstrations = product?.demonstrations || aiAnalysis.demonstrations || ['Uso cotidiano simples']
  const materials = product?.materials || ['material não informado']
  const colors = product?.colors || ['cores naturais do produto']
  const useMoments = product?.useMoments || ['ambiente cotidiano']
  const audience = product?.audience || aiAnalysis.audience || 'Público geral'
  const priceLabel = formatCurrency(product?.price)
  const visualStrength = (product?.demo ?? 70) >= 85
    ? 'demonstração visual forte'
    : 'benefício explicado por uso prático'

  return {
    productId: product?.id || 'produto',
    objective,
    category: product?.category || 'Categoria cotidiana',
    audience,
    priceLabel,
    problem: product?.problem || aiAnalysis.problem || product?.reason || 'Resolver uma dor simples do dia a dia.',
    benefits,
    demonstrations,
    materials,
    colors,
    size: product?.size || 'compacto para uso cotidiano',
    details: product?.details || ['acabamento fiel ao produto real'],
    useMoments,
    naturalEnvironment: useMoments[0] || 'ambiente doméstico coerente',
    visualStrength,
    idealApproach: visualStrength
      ? 'mostrar o produto funcionando logo nos primeiros segundos'
      : 'explicar rapidamente o contexto e então apresentar o uso',
    angleRecommendation: objective === 'Viralizar'
      ? 'começar com hook forte e ação rápida'
      : objective === 'Explicar'
        ? 'priorizar clareza do problema e da solução'
        : 'mostrar valor e resultado prático com leitura imediata',
    summary: `${product?.name || 'Produto'} para ${audience.toLowerCase()}, com foco em ${benefits[0]?.toLowerCase() || 'benefício principal'} e ${visualStrength}.`,
  }
}
